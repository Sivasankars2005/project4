const db = require('../db');

/**
 * Stock Service — All stock adjustment, sale recording, and movement tracking
 */

exports.adjustStock = (productId, amount, type = 'adjustment', notes = '', userId) => {
    return db.transaction(() => {
        const product = db.prepare('SELECT id, stock, name FROM products WHERE id = ? AND user_id = ?').get(productId, userId);
        if (!product) throw new Error('Product not found');

        const newStock = product.stock + amount;
        if (newStock < 0) throw new Error('Insufficient stock');

        db.prepare('UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
            .run(newStock, productId, userId);

        db.prepare(
            'INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(productId, type, Math.abs(amount), product.stock, newStock, notes || `Stock ${amount > 0 ? 'increased' : 'decreased'} by ${Math.abs(amount)}`, userId);

        return { success: true, previousStock: product.stock, newStock, productName: product.name };
    })();
};

exports.recordSale = (productId, quantity, userId) => {
    return db.transaction(() => {
        const product = db.prepare('SELECT id, price, stock, name FROM products WHERE id = ? AND user_id = ?').get(productId, userId);
        if (!product) throw new Error('Product not found');
        if (product.stock < quantity) throw new Error(`Insufficient stock. Available: ${product.stock}`);

        const totalPrice = product.price * quantity;
        const newStock = product.stock - quantity;

        // Record sale
        db.prepare('INSERT INTO sales (product_id, quantity, total_price, user_id) VALUES (?, ?, ?, ?)')
            .run(productId, quantity, totalPrice, userId);

        // Update stock
        db.prepare('UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
            .run(newStock, productId, userId);

        // Log movement
        db.prepare(
            'INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(productId, 'sale', quantity, product.stock, newStock, `Sold ${quantity} units of ${product.name} for $${totalPrice.toFixed(2)}`, userId);

        return { success: true, totalPrice, newStock, productName: product.name };
    })();
};

exports.getMovements = (userId, limit = 50) => {
    return db.prepare(`
    SELECT sm.*, p.name as product_name 
    FROM stock_movements sm
    LEFT JOIN products p ON sm.product_id = p.id
    WHERE sm.user_id = ?
    ORDER BY sm.created_at DESC 
    LIMIT ?
  `).all(userId, limit);
};

exports.getMovementTimeline = (userId, days = 14) => {
    return db.prepare(`
    SELECT 
      date(created_at) as date,
      type,
      sum(quantity) as total_qty,
      count(*) as count
    FROM stock_movements
    WHERE user_id = ? AND created_at >= date('now', '-' || ? || ' days')
    GROUP BY date(created_at), type
    ORDER BY date ASC
  `).all(userId, days);
};
