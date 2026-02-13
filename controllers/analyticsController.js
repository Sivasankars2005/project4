const analyticsService = require('../services/analyticsService');
const stockService = require('../services/stockService');
const db = require('../db');

exports.getAnalytics = (req, res) => {
    try {
        const userId = req.session.userId;
        console.log(`[Analytics] Fetching chart data for User ${userId}...`);

        const categoryData = analyticsService.getCategoryDistribution(userId);
        const stockData = analyticsService.getStockLevels(userId);
        const salesTrend = analyticsService.getSalesTrend(userId, 7);
        const movementTimeline = stockService.getMovementTimeline(userId, 14);

        console.log('[Analytics] Data loaded.', {
            categories: categoryData.length,
            trendPoints: salesTrend.length,
            stockItems: stockData.length,
            timelineEvents: movementTimeline.length,
        });

        res.render('analytics', {
            title: 'Analytical Intelligence',
            categoryData,
            stockData,
            salesTrend,
            movementTimeline,
            activePage: 'analytics'
        });
    } catch (err) {
        console.error('Analytics Error:', err);
        res.status(500).render('error', { title: 'Error', message: 'Failed to load analytics.', layout: false });
    }
};

exports.exportData = (req, res) => {
    try {
        const userId = req.session.userId;
        const productService = require('../services/productService');
        // Get all products for user
        const products = productService.getAll('', '', userId);

        const csvHeader = 'ID,SKU,Name,Category,Price,Stock,MinStock,Description,Created\n';
        const csvRows = products.map(p =>
            `${p.id},"${p.sku || ''}","${p.name}","${p.category}",${p.price},${p.stock},${p.min_stock},"${p.description || ''}","${p.created_at}"`
        ).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
        res.send(csvHeader + csvRows);
    } catch (err) {
        console.error('Export Error:', err);
        res.status(500).send('Export failed');
    }
};

exports.generateReport = (req, res) => {
    try {
        const userId = req.session.userId;
        const stats = analyticsService.getDashboardStats(userId);
        const categories = analyticsService.getCategoryDistribution(userId);

        const report = `
═══════════════════════════════════════════
  INVENTISYNC — FISCAL REPORT
  Generated: ${new Date().toLocaleString()}
═══════════════════════════════════════════

  EXECUTIVE SUMMARY
  ─────────────────
  Total Active Assets:        ${stats.totalProducts}
  Total Categories:           ${stats.totalCategories}
  Low Stock Alerts:           ${stats.lowStock}
  
  FINANCIAL OVERVIEW
  ─────────────────
  Aggregate Portfolio Value:  $${stats.totalValue.toLocaleString()}
  Today's Sales Revenue:      $${stats.todaySales.toLocaleString()}
  All-Time Sales Revenue:     $${stats.totalSalesAllTime.toLocaleString()}
  Weekly Sales Growth:        ${stats.salesGrowth}%

  CATEGORY BREAKDOWN
  ─────────────────
${categories.map(c => `  ${c.category.padEnd(25)} ${c.count} items    $${c.total_value.toLocaleString()}`).join('\n')}

═══════════════════════════════════════════
  CONFIDENTIAL — INTERNAL USE ONLY
═══════════════════════════════════════════
`;
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename=fiscal_report_${new Date().toISOString().split('T')[0]}.txt`);
        res.send(report);
    } catch (err) {
        console.error('Report Error:', err);
        res.status(500).send('Report generation failed');
    }
};
