const db = require('../db');

/**
 * Analytics Service — All backend-computed metrics and chart data
 */

exports.getDashboardStats = () => {
  const totalProducts = db.prepare('SELECT count(*) as count FROM products').get().count;
  const lowStock = db.prepare('SELECT count(*) as count FROM products WHERE stock <= min_stock').get().count;
  const totalValue = db.prepare('SELECT COALESCE(sum(price * stock), 0) as total FROM products').get().total;
  const todaySales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE date(sale_date) = date('now')").get().total;
  const totalSalesAllTime = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales").get().total;
  const todayMovements = db.prepare("SELECT count(*) as count FROM stock_movements WHERE date(created_at) = date('now')").get().count;
  const totalCategories = db.prepare('SELECT count(DISTINCT category) as count FROM products').get().count;

  // Week-over-week sales comparison
  const thisWeekSales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE sale_date >= date('now', '-7 days')").get().total;
  const lastWeekSales = db.prepare("SELECT COALESCE(sum(total_price), 0) as total FROM sales WHERE sale_date >= date('now', '-14 days') AND sale_date < date('now', '-7 days')").get().total;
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

exports.getRecentSales = (limit = 8) => {
  return db.prepare(`
    SELECT s.*, p.name as product_name, p.category as product_category
    FROM sales s 
    LEFT JOIN products p ON s.product_id = p.id 
    ORDER BY s.sale_date DESC 
    LIMIT ?
  `).all(limit);
};

exports.getSalesTrend = (days = 7) => {
  return db.prepare(`
    SELECT date(sale_date) as date, 
           COALESCE(sum(total_price), 0) as total,
           count(*) as transactions
    FROM sales 
    WHERE sale_date >= date('now', '-' || ? || ' days')
    GROUP BY date(sale_date) 
    ORDER BY date ASC
  `).all(days);
};

exports.getCategoryDistribution = () => {
  return db.prepare(`
    SELECT category, 
           count(*) as count, 
           COALESCE(sum(stock), 0) as total_stock,
           COALESCE(sum(price * stock), 0) as total_value
    FROM products 
    GROUP BY category
    ORDER BY total_value DESC
  `).all();
};

exports.getStockLevels = () => {
  return db.prepare(`
    SELECT name, stock, min_stock, 
           CASE WHEN stock <= min_stock THEN 1 ELSE 0 END as is_critical
    FROM products 
    ORDER BY stock ASC 
    LIMIT 10
  `).all();
};

exports.getTopProducts = (limit = 6) => {
  return db.prepare('SELECT * FROM products ORDER BY stock ASC LIMIT ?').all(limit);
};
