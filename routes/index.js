const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const inventoryController = require('../controllers/inventoryController');
const analyticsController = require('../controllers/analyticsController');
const settingsController = require('../controllers/settingsController');

// Landing
router.get('/', (req, res) => {
    res.render('landing', { title: 'Welcome to InventiSync', layout: false });
});

// Dashboard
router.get('/dashboard', dashboardController.getDashboard);

// Inventory CRUD
router.get('/inventory', inventoryController.getInventory);
router.post('/inventory/add', inventoryController.addProduct);
router.post('/inventory/edit', inventoryController.editProduct);
router.post('/inventory/sell', inventoryController.sellProduct);
router.post('/inventory/update-stock', inventoryController.updateStock);
router.get('/inventory/delete/:id', inventoryController.deleteProduct);

// Analytics & Reports
router.get('/analytics', analyticsController.getAnalytics);
router.get('/analytics/export', analyticsController.exportData);
router.get('/analytics/report', analyticsController.generateReport);

// Settings
router.get('/settings', settingsController.getSettings);
router.post('/settings/threshold', settingsController.updateThreshold);
router.post('/settings/update', settingsController.updateSettings);
router.post('/settings/wipe', settingsController.wipeData);
router.post('/settings/reset', settingsController.resetAndSeed);

// System
router.get('/sync', settingsController.syncData);

module.exports = router;
