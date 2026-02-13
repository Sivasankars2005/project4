const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname);
const dbPath = path.join(dbDir, 'inventory.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sku TEXT UNIQUE,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER DEFAULT 10,
    description TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    quantity INTEGER NOT NULL,
    total_price REAL NOT NULL,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    type TEXT NOT NULL CHECK(type IN ('add', 'remove', 'sale', 'restock', 'adjustment')),
    quantity INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    user_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Migration Helper: Ensure columns exist on older databases
function ensureColumnExists(tableName, colName, colDef) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (columns.length > 0 && !columns.some(c => c.name === colName)) {
    console.log(`Migrating: Adding ${colName} to ${tableName}`);
    const cleanDef = colDef.replace(/DEFAULT\s+CURRENT_TIMESTAMP/gi, '');
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${cleanDef}`);
    if (colDef.toUpperCase().includes('CURRENT_TIMESTAMP')) {
      db.exec(`UPDATE ${tableName} SET ${colName} = CURRENT_TIMESTAMP WHERE ${colName} IS NULL`);
    }
  }
}

// Ensure columns for v1.0 and Multi-tenancy
ensureColumnExists('products', 'updated_at', 'DATETIME DEFAULT CURRENT_TIMESTAMP');
ensureColumnExists('products', 'min_stock', 'INTEGER DEFAULT 10');
ensureColumnExists('products', 'sku', 'TEXT');
ensureColumnExists('products', 'description', 'TEXT DEFAULT ""');
ensureColumnExists('products', 'user_id', 'INTEGER DEFAULT 1');

ensureColumnExists('stock_movements', 'notes', 'TEXT DEFAULT ""');
ensureColumnExists('stock_movements', 'created_at', 'DATETIME DEFAULT CURRENT_TIMESTAMP');
ensureColumnExists('stock_movements', 'previous_stock', 'INTEGER DEFAULT 0');
ensureColumnExists('stock_movements', 'new_stock', 'INTEGER DEFAULT 0');
ensureColumnExists('stock_movements', 'user_id', 'INTEGER DEFAULT 1');

ensureColumnExists('sales', 'user_id', 'INTEGER DEFAULT 1');
ensureColumnExists('settings', 'user_id', 'INTEGER DEFAULT 1');

// Initialize default settings (Per User - logic moved to userService/app logic, but keeping global default fallback if simplified)
const defaultSettings = {
  global_threshold: '10',
  company_name: 'InventiSync',
  currency: 'USD'
};

for (const [key, value] of Object.entries(defaultSettings)) {
  const existing = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (!existing) {
    db.prepare('INSERT INTO settings (key, value, user_id) VALUES (?, ?, 1)').run(key, value);
  }
}

// Seed Default Admin User if None Exists
const userCount = db.prepare('SELECT count(*) as count FROM users').get().count;
if (userCount === 0) {
  console.log('Seeding default admin user...');
  // Password: 'password123' (hash generated for example purposes, in real app use bcrypt)
  // $2b$10$EixZaYVK1fsbw1ZfbX3OXePaWrn96pzvPNP/1qD.l2fJz2P/1.1W matches 'password123'
  db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)')
    .run('admin', 'admin@example.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWrn96pzvPNP/1qD.l2fJz2P/1.1W');
}

// Backfill user_id for orphaned records
db.exec('UPDATE products SET user_id = 1 WHERE user_id IS NULL');
db.exec('UPDATE sales SET user_id = 1 WHERE user_id IS NULL');
db.exec('UPDATE stock_movements SET user_id = 1 WHERE user_id IS NULL');
db.exec('UPDATE settings SET user_id = 1 WHERE user_id IS NULL');

// Create indexes
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);
  CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
  CREATE INDEX IF NOT EXISTS idx_movements_date ON stock_movements(created_at);
  CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements(product_id);
  CREATE INDEX IF NOT EXISTS idx_movements_type ON stock_movements(type);
`);

// Seed data if database is empty
const count = db.prepare('SELECT count(*) as count FROM products').get();
if (count.count === 0) {
  console.log('Seeding initial data...');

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

    // Generate realistic sales over the last 14 days
    const products = db.prepare('SELECT id, price, stock FROM products').all();
    for (let day = 13; day >= 0; day--) {
      const salesCount = Math.floor(Math.random() * 4) + 2; // 2-5 sales per day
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

    // Generate some restock movements
    for (let i = 0; i < 8; i++) {
      const prod = products[Math.floor(Math.random() * products.length)];
      const qty = Math.floor(Math.random() * 20) + 10;
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 10));
      insertMovement.run(prod.id, 'restock', qty, prod.stock, prod.stock + qty, `Restocked ${qty} units`, date.toISOString());
    }
  });

  seedTx();
  console.log('Seed data inserted successfully.');
}

module.exports = db;
