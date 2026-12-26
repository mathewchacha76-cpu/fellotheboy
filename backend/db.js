const crypto = require('crypto');
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing.');
}

const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false,
    },
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
});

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

async function initializeDatabase() {
    // Test the PostgreSQL connection.
    await db.query('SELECT 1');

    // Create or update the admin account from Render environment variables.
    if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
        await db.query(
            `INSERT INTO admins(username, hash)
             VALUES($1, $2)
             ON CONFLICT(username)
             DO UPDATE SET hash = EXCLUDED.hash`,
            [
                process.env.ADMIN_USERNAME.trim(),
                hashPassword(process.env.ADMIN_PASSWORD),
            ],
        );

        console.log('Admin account initialized.');
    }

    console.log('PostgreSQL database connected successfully.');
}

async function initializeDatabase() {
    // Test the PostgreSQL connection.
    await db.query('SELECT 1');

    // Create or update the admin account from Render environment variables.
    if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
        await db.query(
            `INSERT INTO admins(username, hash)
             VALUES($1, $2)
             ON CONFLICT(username)
             DO UPDATE SET hash = EXCLUDED.hash`,
            [
                process.env.ADMIN_USERNAME.trim(),
                hashPassword(process.env.ADMIN_PASSWORD),
            ],
        );

        console.log('Admin account initialized.');
    }

    console.log('PostgreSQL database connected successfully.');
}

async function initializeDatabase() {
    // Test the PostgreSQL connection.
    await db.query('SELECT 1');

    // Create or update the admin account from Render environment variables.
    if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
        await db.query(
            `INSERT INTO admins(username, hash)
             VALUES($1, $2)
             ON CONFLICT(username)
             DO UPDATE SET hash = EXCLUDED.hash`,
            [
                process.env.ADMIN_USERNAME.trim(),
                hashPassword(process.env.ADMIN_PASSWORD),
            ],
        );

        console.log('Admin account initialized.');
    }

    console.log('PostgreSQL database connected successfully.');
}

async function initializeDatabase() {
    // Test the PostgreSQL connection.
    await db.query('SELECT 1');

    // Create or update the admin account from Render environment variables.
    if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
        await db.query(
            `INSERT INTO admins(username, hash)
             VALUES($1, $2)
             ON CONFLICT(username)
             DO UPDATE SET hash = EXCLUDED.hash`,
            [
                process.env.ADMIN_USERNAME.trim(),
                hashPassword(process.env.ADMIN_PASSWORD),
            ],
        );

        console.log('Admin account initialized.');
    }

    console.log('PostgreSQL database connected successfully.');
}

module.exports = {
    db,
    hashPw: hashPassword,
    checkPw: checkPassword,
    initializeDatabase,
};