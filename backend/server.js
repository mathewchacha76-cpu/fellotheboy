const crypto = require('crypto');
const express = require('express');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { v2: cloudinary } = require('cloudinary');
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const { db, checkPw, initializeDatabase } = require('./db');
const { pages, render } = require('./pages');
const transporter = process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD
    ? nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_APP_PASSWORD,
        },
    })
    : null;

const app = express();
const frontendDirectory = path.join(__dirname, '../frontend');
const productImagesDirectory = process.env.IMAGES_DIR
    || path.join(__dirname, '../assets/images/products');
const sessions = new Map();
const failures = new Map();

fs.mkdirSync(productImagesDirectory, { recursive: true });

function publicSiteUrl() {
    return process.env.SITE_URL || 'http://localhost:3000';
}

function cleanText(value, maximumLength) {
    if (typeof value !== 'string') {
        return null;
    }

    const text = value.trim();
    return text && text.length <= maximumLength ? text : null;
}

function readCookie(request, name) {
    const entry = (request.headers.cookie || '')
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name}=`));

    return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

function setSessionCookie(response, sessionId) {
    const parts = [
        `sid=${encodeURIComponent(sessionId)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Strict',
        'Max-Age=28800',
    ];

    if (process.env.NODE_ENV === 'production') {
        parts.push('Secure');
    }

    response.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(response) {
    const parts = [
        'sid=',
        'Path=/',
        'HttpOnly',
        'SameSite=Strict',
        'Max-Age=0',
    ];

    if (process.env.NODE_ENV === 'production') {
        parts.push('Secure');
    }

    response.setHeader('Set-Cookie', parts.join('; '));
}

app.set('trust proxy', 1);
app.use((request, response, next) => {
    response.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
    });
    next();
});
app.use('/assets', express.static(path.join(__dirname, '../assets')));
app.use('/product-images', express.static(productImagesDirectory));
app.use(express.static(frontendDirectory, { index: false }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

for (const pagePath in pages) {
    app.get(pagePath, async (request, response, next) => {
        try {
            const html = await render(pagePath, request);
            response.send(html);
        } catch (error) {
            next(error);
        }
    });
}

app.get('/admin', (request, response) => {
    response.sendFile(path.join(frontendDirectory, 'admin.html'));
});

app.get('/robots.txt', (request, response) => {
    response
        .type('text')
        .send(`User-agent: *\nDisallow: /admin\nSitemap: ${publicSiteUrl()}/sitemap.xml`);
});

app.get('/sitemap.xml', (request, response) => {
    const urls = Object.keys(pages)
        .map((pagePath) => `<url><loc>${publicSiteUrl()}${pagePath}</loc></url>`)
        .join('');

    response
        .type('xml')
        .send(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});

app.post('/contact', async (request, response) => {
    const values = [
        cleanText(request.body.name, 80),
        cleanText(request.body.contact, 120),
        cleanText(request.body.message, 1500),
    ];

    if (values.includes(null)) {
        return response.status(400).send('Fill in every field, then try again.');
    }

    // Save the message in the PostgreSQL database.
    await db.query(
        'INSERT INTO messages(name, contact, message, at) VALUES($1, $2, $3, $4)',
        [...values, new Date().toISOString()],
    );

    // Forward the message to Formspree.
    try {
        const formData = new URLSearchParams({
            name: values[0],
            contact: values[1],
            message: values[2],
            _subject: 'New Customer Message - Fello The Boy',
        });

        const formResponse = await fetch(
            'https://formspree.io/f/mwlbalgw',
            {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData.toString(),
            }
        );

        if (!formResponse.ok) {
            console.error('Formspree submission failed:', await formResponse.text());
        } else {
            console.log('Customer message forwarded to Formspree.');
        }
    } catch (error) {
        console.error('Formspree error:', error.message);
    }

    return response.redirect('/contact?sent=1');
});

app.post('/api/login', async (request, response) => {
    let failure = failures.get(request.ip);

    if (!failure || Date.now() - failure.time > 900000) {
        failure = { count: 0, time: Date.now() };
    }

    if (failure.count >= 5) {
        return response.status(429).json({
            error: 'Too many attempts. Wait 15 minutes.',
        });
    }

    const username = String(request.body.username || '');
    const password = String(request.body.password || '');

    const result = await db.query(
        'SELECT * FROM admins WHERE username = $1',
        [username],
    );

    const admin = result.rows[0];

    if (!admin || !checkPw(password, admin.hash)) {
        failures.set(request.ip, {
            count: failure.count + 1,
            time: failure.time,
        });

        return response.status(401).json({
            error: 'Wrong username or password.',
        });
    }

    failures.delete(request.ip);

    const sessionId = crypto.randomBytes(32).toString('hex');

    sessions.set(sessionId, {
        user: admin.username,
        expiresAt: Date.now() + 28800000,
    });

    setSessionCookie(response, sessionId);

    return response
        .set('Cache-Control', 'no-store')
        .json({ ok: true });
});

const adminApi = express.Router();

adminApi.use((request, response, next) => {
    const sessionId = readCookie(request, 'sid');
    const session = sessions.get(sessionId);

    if (!session || session.expiresAt < Date.now()) {
        return response.status(401).json({
            error: 'Log in first.',
        });
    }

    request.user = session.user;
    request.sessionId = sessionId;
    response.set('Cache-Control', 'no-store');
    return next();
});

adminApi.post('/logout', (request, response) => {
    sessions.delete(request.sessionId);
    clearSessionCookie(response);
    response.json({ ok: true });
});

adminApi.get('/data', async (request, response) => {
    const [products, categories, history, messages] = await Promise.all([
        db.query('SELECT * FROM products ORDER BY name'),
        db.query('SELECT name FROM categories ORDER BY name'),
        db.query('SELECT * FROM history ORDER BY id DESC'),
        db.query('SELECT * FROM messages ORDER BY id DESC'),
    ]);

    response.json({
        products: products.rows,
        categories: categories.rows,
        history: history.rows,
        messages: messages.rows,
    });
});

async function saveProduct(request, response) {
    const body = request.body;

    const name = cleanText(body.name, 100);

    const price = body.price === '' || body.price == null
        ? null
        : Number(body.price);

    const categoryResult = await db.query(
        'SELECT 1 FROM categories WHERE name = $1',
        [String(body.category)],
    );

    const categoryExists = categoryResult.rows.length > 0;

    if (
        !name
        || !categoryExists
        || (price !== null && !(price >= 0 && price < 10000000))
    ) {
        return response.status(400).json({
            error: 'Check the name, category and price.',
        });
    }

    const id = Number(request.params.id) || 0;

    let existingProduct = null;

    if (id) {
        const result = await db.query(
            'SELECT price FROM products WHERE id = $1',
            [id],
        );

        existingProduct = result.rows[0];

        if (!existingProduct) {
            return response.status(404).json({
                error: 'Product not found.',
            });
        }
    }

    const oldPrice = existingProduct?.price == null
        ? null
        : Number(existingProduct.price);

    const values = [
        name,
        body.category,
        String(body.description || '').slice(0, 300),
        Boolean(body.available),
        price,
    ];

    let savedId = id;

    if (id) {
        await db.query(
            `UPDATE products
             SET name = $1, category = $2, description = $3,
                 available = $4, price = $5
             WHERE id = $6`,
            [...values, id],
        );
    } else {
        const result = await db.query(
            `INSERT INTO products
             (name, category, description, available, price)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            values,
        );

        savedId = result.rows[0].id;
    }

    if (oldPrice !== price) {
        await db.query(
            `INSERT INTO history(product, old, new, at, admin)
             VALUES($1, $2, $3, $4, $5)`,
            [
                name,
                oldPrice,
                price,
                new Date().toISOString(),
                request.user,
            ],
        );
    }

    return response.json({ id: savedId });
}

adminApi.post('/products', saveProduct);
adminApi.put('/products/:id', saveProduct);

adminApi.delete('/products/:id', async (request, response) => {
    const id = Number(request.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return response.status(400).json({
            error: 'Invalid product ID.',
        });
    }

    const result = await db.query(
        'DELETE FROM products WHERE id = $1',
        [id],
    );

    if (result.rowCount === 0) {
        return response.status(404).json({
            error: 'Product not found.',
        });
    }

    return response.json({ ok: true });
});

adminApi.put(
    '/products/:id/image',
    express.raw({ type: 'image/*', limit: '3mb' }),
    async (request, response) => {
        try {
            const image = request.body;
            const id = Number(request.params.id);
            let extension = '';

            // Check that the uploaded file is a supported image.
            if (Buffer.isBuffer(image)) {
                if (image[0] === 255 && image[1] === 216) {
                    extension = 'jpg';
                } else if (image.toString('latin1', 1, 4) === 'PNG') {
                    extension = 'png';
                } else if (image.toString('latin1', 8, 12) === 'WEBP') {
                    extension = 'webp';
                }
            }

            // Confirm that the product exists.
            const productCheck = await db.query(
                'SELECT 1 FROM products WHERE id = $1',
                [id],
            );

            const productExists = productCheck.rows.length > 0;

            if (!extension || !productExists) {
                return response.status(400).json({
                    error: 'Use a JPG, PNG or WebP photo.',
                });
            }

            // Upload the image to Cloudinary.
            const result = await new Promise((resolve, reject) => {
                const upload = cloudinary.uploader.upload_stream(
                    {
                        folder: 'fello-the-boy/products',
                        public_id: `product-${id}-${Date.now()}`,
                        resource_type: 'image',
                    },
                    (error, result) => {
                        if (error) {
                            reject(error);
                        } else {
                            resolve(result);
                        }
                    },
                );

                upload.end(image);
            });

            // Save the permanent Cloudinary URL in PostgreSQL.
            await db.query(
                'UPDATE products SET image = $1 WHERE id = $2',
                [result.secure_url, id],
            );

            return response.json({ ok: true });

        } catch (error) {
            console.error('Cloudinary upload failed:', error);

            return response.status(500).json({
                error: 'Image upload failed. Please try again.',
            });
        }
    },
);

adminApi.post('/categories', async (request, response) => {
    const name = cleanText(request.body.name, 50);

    if (name) {
        await db.query(
            'INSERT INTO categories(name) VALUES($1) ON CONFLICT(name) DO NOTHING',
            [name],
        );
    }

    response.json({ ok: !!name });
});

adminApi.post('/pin', async (request, response) => {
    await db.query(
        `INSERT INTO settings(k, v)
         VALUES('pin', $1)
         ON CONFLICT(k)
         DO UPDATE SET v = EXCLUDED.v`,
        [String(request.body.pin || '').slice(0, 150)],
    );

    response.json({ ok: true });
});

app.use('/api/admin', adminApi);

app.use((error, request, response, next) => {
    console.error(error.message);
    response.status(error.status || 500).json({
        error: error.status === 413
            ? 'Photo must be under 3 MB.'
            : 'Something went wrong.',
    });
});

const port = process.env.PORT || 3000;

initializeDatabase()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });
    })
    .catch((error) => {
        console.error('Database initialization failed:', error);
        process.exit(1);
    });