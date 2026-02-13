const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const inventoryController = require('../controllers/inventoryController');
const analyticsController = require('../controllers/analyticsController');
const settingsController = require('../controllers/settingsController');
const authController = require('../controllers/authController');
const auth = require('../middleware/authMiddleware');

// Landing (Public)
router.get('/', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.render('landing', { title: 'Welcome to InventiSync', layout: false });
});

// Authentication (Public)
router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);
router.get('/register', authController.getRegister);
router.post('/register', authController.postRegister);
router.get('/forgot-password', authController.getForgotPassword);
router.post('/forgot-password', authController.postForgotPassword);
router.get('/logout', authController.logout);

// Dashboard
router.get('/dashboard', auth, dashboardController.getDashboard);

// Inventory CRUD
router.get('/inventory', auth, inventoryController.getInventory);
router.post('/inventory/add', auth, inventoryController.addProduct);
router.post('/inventory/edit', auth, inventoryController.editProduct);
router.post('/inventory/sell', auth, inventoryController.sellProduct);
router.post('/inventory/update-stock', auth, inventoryController.updateStock);
router.get('/inventory/delete/:id', auth, inventoryController.deleteProduct);

// Analytics & Reports
router.get('/analytics', auth, analyticsController.getAnalytics);
router.get('/analytics/export', auth, analyticsController.exportData);
router.get('/analytics/report', auth, analyticsController.generateReport);

// Settings
router.get('/settings', auth, settingsController.getSettings);
router.post('/settings/threshold', auth, settingsController.updateThreshold);
router.post('/settings/update', auth, settingsController.updateSettings);
router.post('/settings/wipe', auth, settingsController.wipeData);
router.post('/settings/reset', auth, settingsController.resetAndSeed);

// System
router.get('/sync', auth, settingsController.syncData);

module.exports = router;
