const analyticsService = require('../services/analyticsService');
const stockService = require('../services/stockService');
const productService = require('../services/productService');

exports.getDashboard = (req, res) => {
    try {
        console.log('[Dashboard] Fetching stats...');
        const stats = analyticsService.getDashboardStats();
        const recentSales = analyticsService.getRecentSales(5);
        const topProducts = analyticsService.getTopProducts(6);
        const allProducts = productService.getAll();

        console.log('[Dashboard] Stats loaded:', {
            products: stats.totalProducts,
            revenue: stats.totalValue
        });

        res.render('dashboard', {
            title: 'Market Intelligence',
            stats,
            recentSales,
            topProducts,
            allProducts,
            activePage: 'dashboard'
        });
    } catch (err) {
        console.error('Dashboard Error:', err);
        res.status(500).render('error', {
            title: 'Error',
            message: 'Failed to load dashboard data.',
            layout: false
        });
    }
};
