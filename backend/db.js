const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const imagesDirectory = process.env.IMAGES_DIR
    || path.join(__dirname, '../assets/images/products');

fs.mkdirSync(imagesDirectory, { recursive: true });

const databasePath = process.env.DB_PATH || path.join(__dirname, 'fello.db');
const db = new DatabaseSync(databasePath);

db.exec(`
CREATE TABLE IF NOT EXISTS admins(
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    hash TEXT
);
CREATE TABLE IF NOT EXISTS categories(
    name TEXT PRIMARY KEY
);
CREATE TABLE IF NOT EXISTS products(
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    available INTEGER DEFAULT 1,
    image TEXT,
    price REAL
);
CREATE TABLE IF NOT EXISTS history(
    id INTEGER PRIMARY KEY,
    product TEXT,
    old REAL,
    new REAL,
    at TEXT,
    admin TEXT
);
CREATE TABLE IF NOT EXISTS messages(
    id INTEGER PRIMARY KEY,
    name TEXT,
    contact TEXT,
    message TEXT,
    at TEXT
);
CREATE TABLE IF NOT EXISTS settings(
    k TEXT PRIMARY KEY,
    v TEXT
);
`);

if (!db.prepare('SELECT 1 FROM categories').get()) {
    const categoryNames = [
        'Engine Parts',
        'Brake System',
        'Electrical Parts',
        'Tyres and Tubes',
        'Transmission',
        'Accessories',
        'Lubricants',
        'Other Spare Parts',
    ];

    for (const categoryName of categoryNames) {
        db.prepare('INSERT INTO categories VALUES(?)').run(categoryName);
    }

    const starterProducts = {
        'Tyres and Tubes': ['Motorcycle Tyres', 'Inner Tubes'],
        'Brake System': ['Brake Pads', 'Brake Shoes'],
        Transmission: ['Motorcycle Chains', 'Sprockets', 'Clutch Plates'],
        'Engine Parts': ['Spark Plugs', 'Air Filters'],
        Lubricants: ['Engine Oil'],
        'Other Spare Parts': ['Motorcycle Cables', 'Bearings'],
        Accessories: ['Side Mirrors'],
        'Electrical Parts': [
            'Headlights',
            'Indicators',
            'Motorcycle Batteries',
        ],
    };

    for (const [category, productNames] of Object.entries(starterProducts)) {
        for (const productName of productNames) {
            const fileName =
                productName.toLowerCase().replace(/\W+/g, '-') + '.svg';
            const illustration = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="#e8e8e6"/>
    <circle cx="200" cy="125" r="60" fill="none" stroke="#222"
            stroke-width="18" stroke-dasharray="24 7"/>
    <circle cx="200" cy="125" r="18" fill="#d7261e"/>
    <text x="200" y="240" text-anchor="middle" font-family="sans-serif"
          font-size="24">${productName}</text>
</svg>`;

            fs.writeFileSync(path.join(imagesDirectory, fileName),
                illustration,
            );

            db.prepare(
                'INSERT INTO products(name,category,description,image) VALUES(?,?,?,?)',
            ).run(
                productName,
                category,
                `Ask us which ${productName.toLowerCase()} fit your motorcycle model.`,
                fileName,
            );
        }
    }
}

function hashPassword(
    password,
    salt = crypto.randomBytes(16).toString('hex'),
) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function checkPassword(password, storedHash) {
    const [salt, hash] = storedHash.split(':');
    if (!salt || !hash) {
        return false;
    }

    const expectedHash = Buffer.from(hash, 'hex');
    const suppliedHash = Buffer.from(
        crypto.scryptSync(password, salt, 64),
    );

    return (
        expectedHash.length === suppliedHash.length
        && crypto.timingSafeEqual(expectedHash, suppliedHash)
    );
}

// Create or update the Render admin account when credentials are provided.
if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
    db.prepare(`
        INSERT INTO admins(username, hash)
        VALUES(?, ?)
        ON CONFLICT(username)
        DO UPDATE SET hash = excluded.hash
    `).run(
        process.env.ADMIN_USERNAME.trim(),
        hashPassword(process.env.ADMIN_PASSWORD),
    );
}

module.exports = {
    db,
    hashPw: hashPassword,
    checkPw: checkPassword,
};
