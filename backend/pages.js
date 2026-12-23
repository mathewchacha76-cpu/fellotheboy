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

function getMapPin() {
    const setting = db
        .prepare("SELECT v FROM settings WHERE k='pin'")
        .get();
    return setting?.v || 'Nyabohanse, Kuria, Migori, Kenya';
}

const navigationLinks = [
    ['/', 'Home', 'house'],
    ['/about', 'About Us', 'circle-info'],
    ['/products', 'Spare Parts', 'gears'],
    ['/location', 'Our Location', 'location-dot'],
    ['/contact', 'Contact Us', 'phone'],
].map(([href, label, icon]) => `
    <a href="${href}">
        <i class="fa-solid fa-${icon}"></i> ${label}
    </a>
`).join('');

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

function mapSection() {
    const pin = getMapPin();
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
        <a href="mailto:felletheboy@gmail.com">
            felletheboy@gmail.com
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

function productGrid(searchText, selectedCategory) {
    const products = db.prepare(`
        SELECT name, category, description, available, image
        FROM products
        WHERE name LIKE ?
          AND (? = '' OR category = ?)
        ORDER BY name
    `).all(`%${searchText}%`, selectedCategory, selectedCategory);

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
                <img src="/product-images/${escapeHtml(product.image || 'none.svg')}"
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
        () => `
            <section class="hero">
                <h1>Your trusted motorcycle spare parts shop in Nyabohanse</h1>
                <p>
                    Quality motorcycle repair parts and accessories.
                    Visit us at Nyabohanse Town, Kuria, or contact us
                    today for assistance.
                </p>
                ${button('/products', 'Explore Our Products')}
                ${whatsappButton}
            </section>
        `,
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
        (request) => {
            const searchText = String(request.query.q || '');
            const selectedCategory = String(request.query.c || '');
            const categories = db.prepare('SELECT name FROM categories').all();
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
                ${productGrid(searchText, selectedCategory)}
            `;
        },
    ],
    '/location': [
        'Our location near Mabera and Sirare',
        () => `
            <h1>Our location</h1>
            ${locationDescription}
            ${mapSection()}
        `,
    ],
    '/contact': [
        'Contact us',
        (request) => `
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
            ${mapSection()}
        `,
    ],
};

function render(pagePath, request) {
    const [pageTitle, getBody] = pages[pagePath];
    const fullTitle = `${pageTitle} | ${BUSINESS_NAME}`;
    const siteUrl =
        process.env.SITE_URL || 'http://localhost:3000';
    const description =
        'Motorcycle spare parts in Nyabohanse, repair parts in Kuria '
        + 'and accessories in Migori, near Mabera and Sirare.';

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
            ${navigationLinks}
            ${button(
                whatsappUrl(),
                'WhatsApp',
                'wa',
            )}
        </nav>
    </header>
    <main>${getBody(request)}</main>
    <footer>
        ${brand}
        <p>Motorcycle spare parts and accessories.</p>
        <nav>${navigationLinks}</nav>
        ${contactDetails}
        <p>&copy; ${new Date().getFullYear()} ${BUSINESS_NAME}</p>
    </footer>
    <a class="float"
       href="${whatsappUrl()}"
       aria-label="WhatsApp">
        <i class="fa-brands fa-whatsapp"></i>
    </a>
</body>
</html>`;
}

module.exports = { pages, render };
