const db = require('../db');
const bcrypt = require('bcrypt');

exports.create = async ({ username, email, password }) => {
    // Normalize inputs
    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();

    // Check if user exists
    const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(cleanUsername, cleanEmail);
    if (existing) {
        throw new Error('Username or email already exists.');
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const result = db.prepare(
        'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'
    ).run(cleanUsername, cleanEmail, passwordHash);

    // Initialize per-user settings
    const defaultSettings = {
        global_threshold: '10',
        company_name: 'InventiSync',
        currency: 'USD'
    };

    // Seed settings for new user
    for (const [key, value] of Object.entries(defaultSettings)) {
        db.prepare('INSERT INTO settings (key, value, user_id) VALUES (?, ?, ?)').run(key, value, result.lastInsertRowid);
    }

    return result.lastInsertRowid;
};

exports.findByUsername = (identifier) => {
    const term = identifier.toLowerCase().trim();
    return db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(term, term);
};

exports.findById = (id) => {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
};

exports.verifyPassword = async (user, password) => {
    return await bcrypt.compare(password, user.password_hash);
};
