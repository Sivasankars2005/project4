const db = require('../db');


/**
 * Settings Service — Configuration persistence and system operations
 */

exports.get = (key, userId) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ? AND user_id = ?').get(key, userId);
    return row ? row.value : null;
};

exports.set = (key, value, userId) => {
    return db.prepare('INSERT OR REPLACE INTO settings (key, value, user_id) VALUES (?, ?, ?)').run(key, value.toString(), userId);
};

exports.getAll = (userId) => {
    const rows = db.prepare('SELECT * FROM settings WHERE user_id = ?').all(userId);
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    return settings;
};

exports.wipeAllData = (userId) => {
    return db.transaction(() => {
        // Enforce deletion only for user's data
        // Since products have user_id and others have user_id, we can delete by user_id directly
        // But stock_movements & sales reference products. If we delete products, cascade handles it?
        // Let's be manual to be safe for now, or just delete products and rely on cascade if ON DELETE CASCADE set.
        // In db/index.js we set ON DELETE CASCADE for users, but for sales->products it's SET NULL.
        // Wait, sales has user_id now. stock_movements has user_id. Products has user_id.
        // Safe to delete from all 3 by user_id.

        db.prepare('DELETE FROM stock_movements WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM sales WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM products WHERE user_id = ?').run(userId);
    })();
};

exports.resetAndSeed = (userId) => {
    // Wipe first
    db.transaction(() => {
        db.prepare('DELETE FROM stock_movements WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM sales WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM products WHERE user_id = ?').run(userId);
    })();

    // Reseed
    const insertProduct = db.prepare('INSERT INTO products (name, sku, category, price, stock, min_stock, description, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const insertMovement = db.prepare('INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const insertSale = db.prepare('INSERT INTO sales (product_id, quantity, total_price, sale_date, user_id) VALUES (?, ?, ?, ?, ?)');

    const seedProducts = [
        ['Laptop Pro 16"', 'SKU-LP16', 'Electronics', 1299.99, 24, 5, 'High-performance laptop with M3 chip'],
        ['Ergonomic Chair', 'SKU-EC01', 'Furniture', 449.00, 18, 8, 'Lumbar support office chair'],
        ['Mechanical Keyboard', 'SKU-MK01', 'Accessories', 159.99, 52, 15, 'Cherry MX Brown switches'],
        ['USB-C Hub 7-in-1', 'SKU-UH07', 'Accessories', 69.99, 85, 20, 'Multi-port adapter'],
        ['4K Monitor 27"', 'SKU-MN27', 'Electronics', 549.99, 14, 5, 'IPS panel, 144Hz refresh'],
        ['Standing Desk', 'SKU-SD01', 'Furniture', 699.00, 7, 3, 'Electric height-adjustable'],
        ['Wireless Mouse', 'SKU-WM01', 'Accessories', 79.99, 120, 25, 'Ergonomic vertical mouse'],
        ['Noise Cancelling Headphones', 'SKU-NC01', 'Electronics', 349.99, 31, 10, 'ANC with 30h battery'],
        ['Webcam 4K', 'SKU-WC01', 'Electronics', 129.99, 42, 10, 'Auto-focus with ring light'],
        ['Cable Management Kit', 'SKU-CM01', 'Accessories', 29.99, 200, 30, 'Under-desk cable organizer'],
    ];

    const seedTx = db.transaction(() => {
        const addedProducts = [];
        for (const p of seedProducts) {
            const result = insertProduct.run(...p, userId);
            insertMovement.run(result.lastInsertRowid, 'add', p[4], 0, p[4], 'Initial stock', new Date().toISOString(), userId);
            addedProducts.push({ id: result.lastInsertRowid, price: p[3], stock: p[4] });
        }

        // Generate realistic sales over the last 14 days
        for (let day = 13; day >= 0; day--) {
            const salesCount = Math.floor(Math.random() * 4) + 2;
            for (let s = 0; s < salesCount; s++) {
                const prod = addedProducts[Math.floor(Math.random() * addedProducts.length)];
                const qty = Math.floor(Math.random() * 3) + 1;
                const date = new Date();
                date.setDate(date.getDate() - day);
                date.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60));

                // Only sale if stock available (simple check) -- logic simplified for seed
                insertSale.run(prod.id, qty, prod.price * qty, date.toISOString(), userId);
                insertMovement.run(prod.id, 'sale', qty, prod.stock, Math.max(0, prod.stock - qty), `Sale of ${qty} units`, date.toISOString(), userId);
            }
        }
    });

    seedTx();
};
