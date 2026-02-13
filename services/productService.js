const db = require('../db');

/**
 * Product Service — All product CRUD and query logic
 */

exports.getAll = (search = '', category = '') => {
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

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

exports.getById = (id) => {
    return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
};

exports.create = ({ name, sku, category, price, stock, min_stock, description }) => {
    const result = db.prepare(
        'INSERT INTO products (name, sku, category, price, stock, min_stock, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(name, sku || null, category, price, stock, min_stock || 10, description || '');

    // Log initial stock movement
    if (stock > 0) {
        db.prepare(
            'INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(result.lastInsertRowid, 'add', stock, 0, stock, 'Initial stock on product creation');
    }

    return result;
};

exports.update = ({ id, name, category, price, min_stock, description }) => {
    return db.prepare(
        'UPDATE products SET name = ?, category = ?, price = ?, min_stock = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(name, category, price, min_stock, description || '', id);
};

exports.delete = (id) => {
    return db.transaction(() => {
        db.prepare('DELETE FROM stock_movements WHERE product_id = ?').run(id);
        db.prepare('DELETE FROM sales WHERE product_id = ?').run(id);
        db.prepare('DELETE FROM products WHERE id = ?').run(id);
    })();
};

exports.getCategories = () => {
    return db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all().map(r => r.category);
};

exports.getLowStock = () => {
    return db.prepare('SELECT * FROM products WHERE stock <= min_stock ORDER BY stock ASC').all();
};

exports.getTopByValue = (limit = 6) => {
    return db.prepare('SELECT *, (price * stock) as total_value FROM products ORDER BY total_value DESC LIMIT ?').all(limit);
};

exports.count = () => {
    return db.prepare('SELECT count(*) as count FROM products').get().count;
};
