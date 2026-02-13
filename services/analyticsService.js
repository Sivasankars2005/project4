const db = require('../db');

/**
 * Analytics Service — All backend-computed metrics and chart data
 */

exports.getDashboardStats = (userId) => {
  const totalProducts = db.prepare('SELECT count(*) as count FROM products WHERE user_id = ?').get(userId).count;
  const lowStock = db.prepare('SELECT count(*) as count FROM products WHERE stock <= min_stock AND user_id = ?').get(userId).count;
  const totalValue = db.prepare('SELECT COALESCE(sum(price * stock), 0) as total FROM products WHERE user_id = ?').get(userId).total;
  const todaySales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE date(sale_date) = date('now') AND user_id = ?").get(userId).total;
  const totalSalesAllTime = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE user_id = ?").get(userId).total;
  const todayMovements = db.prepare("SELECT count(*) as count FROM stock_movements WHERE date(created_at) = date('now') AND user_id = ?").get(userId).count;
  const totalCategories = db.prepare('SELECT count(DISTINCT category) as count FROM products WHERE user_id = ?').get(userId).count;

  // Week-over-week sales comparison
  const thisWeekSales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE sale_date >= date('now', '-7 days') AND user_id = ?").get(userId).total;
  const lastWeekSales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE sale_date >= date('now', '-14 days') AND sale_date < date('now', '-7 days') AND user_id = ?").get(userId).total;
  const salesGrowth = lastWeekSales > 0 ? (((thisWeekSales - lastWeekSales) / lastWeekSales) * 100).toFixed(1) : 0;

  return {
    totalProducts,
    lowStock,
    totalValue,
    todaySales,
    totalSalesAllTime,
    todayMovements,
    totalCategories,
    thisWeekSales,
    salesGrowth
  };
};

exports.getRecentSales = (userId, limit = 8) => {
  return db.prepare(`
    SELECT s.*, p.name as product_name, p.category as product_category
    FROM sales s 
    LEFT JOIN products p ON s.product_id = p.id 
    WHERE s.user_id = ?
    ORDER BY s.sale_date DESC 
    LIMIT ?
  `).all(userId, limit);
};

exports.getSalesTrend = (userId, days = 7) => {
  return db.prepare(`
    SELECT date(sale_date) as date, 
           COALESCE(sum(total_price), 0) as total,
           count(*) as transactions
    FROM sales 
    WHERE user_id = ? AND sale_date >= date('now', '-' || ? || ' days')
    GROUP BY date(sale_date) 
    ORDER BY date ASC
  `).all(userId, days);
};

exports.getCategoryDistribution = (userId) => {
  return db.prepare(`
    SELECT category, 
           count(*) as count, 
           COALESCE(sum(stock), 0) as total_stock,
           COALESCE(sum(price * stock), 0) as total_value
    FROM products 
    WHERE user_id = ?
    GROUP BY category
    ORDER BY total_value DESC
  `).all(userId);
};

exports.getStockLevels = (userId) => {
  return db.prepare(`
    SELECT name, stock, min_stock, 
           CASE WHEN stock <= min_stock THEN 1 ELSE 0 END as is_critical
    FROM products 
    WHERE user_id = ?
    ORDER BY stock ASC 
    LIMIT 10
  `).all(userId);
};

exports.getTopProducts = (userId, limit = 6) => {
  return db.prepare('SELECT * FROM products WHERE user_id = ? ORDER BY stock ASC LIMIT ?').all(userId, limit);
};
