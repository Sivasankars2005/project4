const analyticsService = require('../services/analyticsService');
const stockService = require('../services/stockService');
const db = require('../db');

exports.getAnalytics = (req, res) => {
    try {
        console.log('[Analytics] Fetching chart data...');
        const categoryData = analyticsService.getCategoryDistribution();
        const stockData = analyticsService.getStockLevels();
        const salesTrend = analyticsService.getSalesTrend(7);
        const movementTimeline = stockService.getMovementTimeline(14);
        console.log('[Analytics] Data loaded.', {
            categories: categoryData.length,
            trendPoints: salesTrend.length,
            stockItems: stockData.length,
            timelineEvents: movementTimeline.length,
            sampleTrend: salesTrend[0]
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
        const products = db.prepare('SELECT * FROM products').all();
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
        const stats = analyticsService.getDashboardStats();
        const categories = analyticsService.getCategoryDistribution();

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
