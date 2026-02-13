const analyticsService = require('../services/analyticsService');
const stockService = require('../services/stockService');
const productService = require('../services/productService');

exports.getDashboard = (req, res) => {
    try {
        const userId = req.session.userId;
        console.log(`[Dashboard] Fetching stats for User ${userId}...`);

        const stats = analyticsService.getDashboardStats(userId);
        const recentSales = analyticsService.getRecentSales(userId, 5);
        const topProducts = analyticsService.getTopProducts(userId, 6);
        // getAll expects (search, category, userId)
        const allProducts = productService.getAll('', '', userId);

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
