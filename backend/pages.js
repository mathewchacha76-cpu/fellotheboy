const { db } = require('./db');

const BUSINESS_NAME = 'Fello The Boy Motorcycle Repair Parts';
const BUSINESS_LOCATION =
    'Nyabohanse Town, Kuria, Migori County, Kenya';
const WHATSAPP_PHONE = '254742192705';

function escapeHtml(value) {
    return String(value ?? '').replace(
        /[&<>"']/g,
        (character) => `&#${character.charCodeAt(0)};`,
    );
}

function whatsappUrl(message = '') {
    const text = message
        ? `?text=${encodeURIComponent(message)}`
        : '';
    return `https://wa.me/${WHATSAPP_PHONE}${text}`;
}

async function getMapPin() {
    const result = await db.query(
        "SELECT v FROM settings WHERE k = 'pin'",
    );

    return result.rows[0]?.v
        || 'Nyabohanse, Kuria, Migori, Kenya';
}

function navigationLinks(currentPath) {
    const links = [
        ['/', 'Home', 'house'],
        ['/about', 'About Us', 'circle-info'],
        ['/products', 'Spare Parts', 'gears'],
        ['/location', 'Our Location', 'location-dot'],
        ['/contact', 'Contact Us', 'phone'],
    ];

    return links.map(([href, label, icon]) => {
        const active = href === currentPath;

        return `
            <a href="${href}"
               class="${active ? 'active' : ''}"
               ${active ? 'aria-current="page"' : ''}>
                <i class="fa-solid fa-${icon}"></i> ${label}
            </a>
        `;
    }).join('');
}

function dashboardMenu(currentPath) {
    const links = [
        ['/', 'Home', 'house'],
        ['/about', 'About Us', 'circle-info'],
        ['/products', 'Spare Parts', 'gears'],
        ['/location', 'Our Location', 'location-dot'],
        ['/contact', 'Contact Us', 'phone'],
    ];

    return `
        <details class="dashboard-dropdown">
            <summary>
                <i class="fa-solid fa-bars"></i>
                Dashboard
                <i class="fa-solid fa-chevron-down"></i>
            </summary>

            <div class="dashboard-menu">
                ${links.map(([href, label, icon]) => {
        const active = href === currentPath;

        return `
                        <a href="${href}"
                           class="${active ? 'active' : ''}"
                           ${active ? 'aria-current="page"' : ''}>
                            <i class="fa-solid fa-${icon}"></i>
                            ${label}
                        </a>
                    `;
    }).join('')}
            </div>
        </details>
    `;
}

const brand = `
    <a class="brand" href="/">
        <img src="/assets/images/logo/logo.svg"
             alt="" width="48" height="48">
        <span>
            <b>Fello The Boy</b>
            Motorcycle Repair Parts
        </span>
    </a>
`;

function button(href, label, extraClass = '') {
    return `
        <a class="btn ${extraClass}"
           href="${escapeHtml(href)}">${label}</a>
    `;
}

const whatsappButton = button(
    whatsappUrl(),
    '<i class="fa-brands fa-whatsapp"></i> Chat With Us on WhatsApp',
    'wa',
);

async function mapSection() {
    const pin = await getMapPin();
    const directionsUrl =
        'https://www.google.com/maps/dir/?api=1&destination='
        + encodeURIComponent(pin);

    return `
        <iframe title="Map of Nyabohanse"
                loading="lazy"
                src="https://www.google.com/maps?q=${encodeURIComponent(pin)}&output=embed">
        </iframe>
        <p>${button(
        directionsUrl,
        '<i class="fa-solid fa-location-arrow"></i> Get Directions',
    )}</p>
    `;
}

const locationDescription = `
    <p>
        Located in Nyabohanse Town, Kuria, past Mabera and before
        reaching Sirare.
    </p>
`;

const contactDetails = `
    <p>
        <i class="fa-solid fa-envelope"></i>
        <a href="mailto:felixmokabwa@gmail.com">
            felixmokabwa@gmail.com
        </a>
        <br>
        <i class="fa-solid fa-phone"></i>
        <a href="tel:+254742192705">+254 742 192705</a>
        <br>
        <i class="fa-brands fa-whatsapp"></i>
        <a href="${whatsappUrl()}">WhatsApp us</a>
        <br>
        <i class="fa-solid fa-location-dot"></i>
        ${BUSINESS_LOCATION}
    </p>
`;

async function productGrid(searchText, selectedCategory) {
    const result = await db.query(`
        SELECT name, category, description, available, image
        FROM products
        WHERE name ILIKE $1
          AND ($2 = '' OR category = $2)
        ORDER BY name
    `, [`%${searchText}%`, selectedCategory]);

    const products = result.rows;

    if (!products.length) {
        return '<p>No parts match. Ask us on WhatsApp.</p>';
    }

    const productCards = products.map((product) => {
        const inquiry = `Hello ${BUSINESS_NAME}. I am interested in `
            + `${product.name}. Kindly provide me with its price `
            + 'and availability.';
        const stockLabel = product.available
            ? 'In stock'
            : 'Out of stock';
        const stockClass = product.available ? 'in' : 'out';

        return `
            <article>
                <img src="${escapeHtml(
            product.image && /^https?:\/\//i.test(product.image)
                ? product.image
                : `/product-images/${encodeURIComponent(product.image || 'none.svg')}`
        )}"
        alt="${escapeHtml(product.name)}"
        loading="lazy">
                <small>${escapeHtml(product.category)}</small>
                <h3>${escapeHtml(product.name)}</h3>
                <p>${escapeHtml(product.description)}</p>
                <p class="${stockClass}">${stockLabel}</p>
                ${button(
            whatsappUrl(inquiry),
            'Request price on WhatsApp',
            'wa',
        )}
            </article>
        `;
    }).join('');

    return `<div class="grid">${productCards}</div>`;
}

const pages = {
    '/': [
        'Motorcycle spare parts in Nyabohanse',
        async () => {
            const productsHtml = await productGrid('', '');

            return `
        <section class="hero">
            <div class="hero-content">
                <span class="hero-label">FELLO THE BOY MOTORCYCLE PARTS</span>

                <h1>Your Trusted Motorcycle Spare Parts Shop</h1>

                <p>
                    Find quality motorcycle repair parts and accessories.
                    Visit our shop in Nyabohanse or contact us today.
                </p>

                <div class="hero-buttons">
                    ${button('#home-products', 'Browse Our Products')}
                </div>
            </div>
        </section>
         <section class="home-about" id="home-about">
    <div class="about-content">
        <h2>About Fello The Boy</h2>

        <p>
            Welcome to Fello The Boy Motorcycle Repair Parts.
            We provide motorcycle repair parts and accessories
            to help keep your motorcycle running.
        </p>

        <p>
            Visit our shop in Nyabohanse Town, Kuria, Migori County,
            or contact us for assistance with the parts you need.
        </p>
    </div>
</section>
        <section class="home-products" id="home-products">

            <div class="section-heading">
                <h2>Our Motorcycle Spare Parts</h2>

                <p>
                    Explore our products below. Contact us for prices
                    and availability.
                </p>
            </div>

           ${productsHtml} 

                        <div class="view-all">
                ${button('/products', 'View Full Catalogue')}
            </div>

        </section>

        <section class="home-contact" id="home-contact">
            <div class="contact-content">
                <h2>Get In Touch With Us</h2>

                <p>
                    Need help finding a motorcycle spare part?
                    Have questions about availability?
                    Contact us today. We are ready to assist you.
                </p>

                ${contactDetails}

                <div class="contact-buttons">
                    ${button('/contact', 'Contact Us')}
                    ${whatsappButton}
                </div>
            </div>
        </section>
            `;
        },
    ],
    '/about': [
        'About us',
        () => `
            <h1>About us</h1>
            <p>
                ${BUSINESS_NAME} serves motorcycle owners, mechanics,
                riders and customers looking for repair parts and accessories.
            </p>
            ${locationDescription}
            <h2>Quality and reliability</h2>
            <p>
                We aim to supply dependable parts and to help you find
                the right one for your motorcycle.
            </p>
            <h2>Customer service</h2>
            <p>
                Visit, call or send a WhatsApp message and tell us your
                motorcycle model and the part you need.
            </p>
        `,
    ],
    '/products': [
        'Motorcycle repair parts and accessories',
        async (request) => {
            const searchText = String(request.query.q || '');
            const selectedCategory = String(request.query.c || '');
            const categoryResult = await db.query(
                'SELECT name FROM categories ORDER BY name',
            );

            const categories = categoryResult.rows;
            const categoryOptions = categories.map((category) => `
                <option${category.name === selectedCategory ? ' selected' : ''}>
                    ${escapeHtml(category.name)}
                </option>
            `).join('');

            return `
                <h1>Spare parts</h1>
                <form class="search">
                    <input name="q"
                           value="${escapeHtml(searchText)}"
                           placeholder="Search by part name"
                           aria-label="Search">
                    <select name="c" aria-label="Category">
                        <option value="">All categories</option>
                        ${categoryOptions}
                    </select>
                    <button class="btn">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        Search
                    </button>
                </form>
                ${await productGrid(searchText, selectedCategory)}
            `;
        },
    ],
    '/location': [
        'Our location near Mabera and Sirare',
        async () => `
            <h1>Our location</h1>
            ${locationDescription}
            ${await mapSection()}
        `,
    ],
    '/contact': [
        'Contact us',
        async (request) => `
            <h1>Contact us</h1>
            <h2>${BUSINESS_NAME}</h2>
            ${contactDetails}
            ${request.query.sent
                ? '<p class="in" role="status">Message sent.</p>'
                : ''}
            <form method="post" action="/contact" class="stack">
                <label>
                    Your name
                    <input name="name" required maxlength="80">
                </label>
                <label>
                    Email or phone
                    <input name="contact" required minlength="7" maxlength="120">
                </label>
                <label>
                    Message
                    <textarea name="message"
                              required maxlength="1500"
                              rows="5"></textarea>
                </label>
                <button class="btn">Send message</button>
            </form>
            ${await mapSection()}
        `,
    ],
};

async function render(pagePath, request) {
    const [pageTitle, getBody] = pages[pagePath];
    const fullTitle = `${pageTitle} | ${BUSINESS_NAME}`;
    const siteUrl =
        process.env.SITE_URL || 'http://localhost:3000';
    const description =
        'Motorcycle spare parts in Nyabohanse, repair parts in Kuria '
        + 'and accessories in Migori, near Mabera and Sirare.';

    const body = await getBody(request);

    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${fullTitle}</title>
    <meta name="description" content="${description}">
    <meta property="og:title" content="${fullTitle}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${escapeHtml(siteUrl + pagePath)}">
    <meta property="og:type" content="website">
    <link rel="icon" href="/assets/images/logo/logo.svg">
    <link rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <header>
    ${brand}
    <nav>
        ${dashboardMenu(pagePath)}
        ${button(
        whatsappUrl(),
        'WhatsApp',
        'wa',
    )}
    </nav>
</header>
    <main>${body}</main>
    <footer>
    ${brand}
    <p>Motorcycle spare parts and accessories.</p>
    <p>&copy; ${new Date().getFullYear()} ${BUSINESS_NAME}</p>
    </footer>
    <a class="float"
       href="${whatsappUrl()}"
       aria-label="WhatsApp">
        <i class="fa-brands fa-whatsapp"></i>
        </a>

    <script>
        const dashboard = document.querySelector('.dashboard-dropdown');

        if (dashboard) {
            document.addEventListener('click', (event) => {
                if (!dashboard.contains(event.target)) {
                    dashboard.open = false;
                }
            });

            dashboard.querySelectorAll('.dashboard-menu a').forEach((link) => {
                link.addEventListener('click', () => {
                    dashboard.open = false;
                });
            });

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    dashboard.open = false;
                }
            });
        }
       </script>
</body>
</html>
`;
}

module.exports = { pages, render };
