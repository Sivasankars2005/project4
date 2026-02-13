const db = require('../db');

/**
 * Product Service — All product CRUD and query logic
 */

exports.getAll = (search = '', category = '', userId) => {
    let query = 'SELECT * FROM products WHERE user_id = ?';
    const params = [userId];

    if (search) {
        query += ' AND (name LIKE ? OR sku LIKE ? OR description LIKE ?)';
        const term = `%${search}%`;
        params.push(term, term, term);
    }

    if (category) {
        query += ' AND category = ?';
        params.push(category);
    }

    query += ' ORDER BY updated_at DESC';
    return db.prepare(query).all(...params);
};

exports.getById = (id, userId) => {
    return db.prepare('SELECT * FROM products WHERE id = ? AND user_id = ?').get(id, userId);
};

exports.create = ({ name, sku, category, price, stock, min_stock, description }, userId) => {
    const result = db.prepare(
        'INSERT INTO products (name, sku, category, price, stock, min_stock, description, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(name, sku || null, category, price, stock, min_stock || 10, description || '', userId);

    // Log initial stock movement
    if (stock > 0) {
        db.prepare(
            'INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(result.lastInsertRowid, 'add', stock, 0, stock, 'Initial stock on product creation', userId);
    }

    return result;
};

exports.update = ({ id, name, category, price, min_stock, description }, userId) => {
    return db.prepare(
        'UPDATE products SET name = ?, category = ?, price = ?, min_stock = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
    ).run(name, category, price, min_stock, description || '', id, userId);
};

exports.delete = (id, userId) => {
    // Ensure product belongs to user before deleting
    const product = db.prepare('SELECT id FROM products WHERE id = ? AND user_id = ?').get(id, userId);
    if (!product) return { changes: 0 };

    return db.transaction(() => {
        db.prepare('DELETE FROM stock_movements WHERE product_id = ?').run(id);
        db.prepare('DELETE FROM sales WHERE product_id = ?').run(id);
        db.prepare('DELETE FROM products WHERE id = ?').run(id);
    })();
};

exports.getCategories = (userId) => {
    return db.prepare('SELECT DISTINCT category FROM products WHERE user_id = ? ORDER BY category').all(userId).map(r => r.category);
};

exports.getLowStock = (userId) => {
    return db.prepare('SELECT * FROM products WHERE stock <= min_stock AND user_id = ? ORDER BY stock ASC').all(userId);
};

exports.getTopByValue = (userId, limit = 6) => {
    return db.prepare('SELECT *, (price * stock) as total_value FROM products WHERE user_id = ? ORDER BY total_value DESC LIMIT ?').all(userId, limit);
};

exports.count = (userId) => {
    const res = db.prepare('SELECT count(*) as count FROM products WHERE user_id = ?').get(userId);
    return res ? res.count : 0;
};
