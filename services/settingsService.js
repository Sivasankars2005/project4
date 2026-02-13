const db = require('../db');

/**
 * Settings Service — Configuration persistence and system operations
 */

exports.get = (key) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
};

exports.set = (key, value) => {
    return db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value.toString());
};

exports.getAll = () => {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    return settings;
};

exports.wipeAllData = () => {
    return db.transaction(() => {
        db.prepare('DELETE FROM stock_movements').run();
        db.prepare('DELETE FROM sales').run();
        db.prepare('DELETE FROM products').run();
    })();
};

exports.resetAndSeed = () => {
    // Wipe first
    db.transaction(() => {
        db.prepare('DELETE FROM stock_movements').run();
        db.prepare('DELETE FROM sales').run();
        db.prepare('DELETE FROM products').run();
    })();

    // Reseed
    const insertProduct = db.prepare('INSERT INTO products (name, sku, category, price, stock, min_stock, description) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const insertMovement = db.prepare('INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const insertSale = db.prepare('INSERT INTO sales (product_id, quantity, total_price, sale_date) VALUES (?, ?, ?, ?)');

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
        for (const p of seedProducts) {
            const result = insertProduct.run(...p);
            insertMovement.run(result.lastInsertRowid, 'add', p[4], 0, p[4], 'Initial stock', new Date().toISOString());
        }

        const products = db.prepare('SELECT id, price, stock FROM products').all();
        for (let day = 13; day >= 0; day--) {
            const salesCount = Math.floor(Math.random() * 4) + 2;
            for (let s = 0; s < salesCount; s++) {
                const prod = products[Math.floor(Math.random() * products.length)];
                const qty = Math.floor(Math.random() * 3) + 1;
                const date = new Date();
                date.setDate(date.getDate() - day);
                date.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60));
                insertSale.run(prod.id, qty, prod.price * qty, date.toISOString());
                insertMovement.run(prod.id, 'sale', qty, prod.stock, Math.max(0, prod.stock - qty), `Sale of ${qty} units`, date.toISOString());
            }
        }
    });

    seedTx();
};
