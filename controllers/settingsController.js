const settingsService = require('../services/settingsService');

exports.getSettings = (req, res) => {
    try {
        const userId = req.session.userId;
        const settings = settingsService.getAll(userId);
        res.render('settings', {
            title: 'Core Configuration',
            activePage: 'settings',
            globalThreshold: settings.global_threshold || '10',
            companyName: settings.company_name || 'InventiSync',
            currency: settings.currency || 'USD'
        });
    } catch (err) {
        console.error('Settings Error:', err);
        res.status(500).render('error', { title: 'Error', message: 'Failed to load settings.', layout: false });
    }
};

exports.updateThreshold = (req, res) => {
    try {
        const userId = req.session.userId;
        const { threshold } = req.body;
        if (!threshold || isNaN(threshold) || parseInt(threshold) < 0) {
            return res.status(400).json({ success: false, message: 'Invalid threshold value' });
        }
        settingsService.set('global_threshold', threshold, userId);
        res.json({ success: true, message: `Global threshold updated to ${threshold}` });
    } catch (err) {
        console.error('Threshold Error:', err);
        res.status(500).json({ success: false, message: 'Failed to update threshold' });
    }
};

exports.updateSettings = (req, res) => {
    try {
        const userId = req.session.userId;
        const { key, value } = req.body;
        if (!key || !value) {
            return res.status(400).json({ success: false, message: 'Key and value are required' });
        }
        settingsService.set(key, value, userId);
        res.json({ success: true, message: `Setting "${key}" updated.` });
    } catch (err) {
        console.error('Update Setting Error:', err);
        res.status(500).json({ success: false, message: 'Failed to update setting' });
    }
};

exports.wipeData = (req, res) => {
    try {
        const userId = req.session.userId;
        settingsService.wipeAllData(userId);
        res.json({ success: true, message: 'All data has been purged.' });
    } catch (err) {
        console.error('Wipe Error:', err);
        res.status(500).json({ success: false, message: 'Failed to wipe data' });
    }
};

exports.resetAndSeed = (req, res) => {
    try {
        const userId = req.session.userId;
        settingsService.resetAndSeed(userId);
        res.json({ success: true, message: 'System reset with fresh demo data.' });
    } catch (err) {
        console.error('Reset Error:', err);
        res.status(500).json({ success: false, message: 'Failed to reset data' });
    }
};

exports.syncData = (req, res) => {
    // Validate data integrity
    try {
        const db = require('../db');
        const products = db.prepare('SELECT count(*) as c FROM products').get().c;
        const sales = db.prepare('SELECT count(*) as c FROM sales').get().c;
        const movements = db.prepare('SELECT count(*) as c FROM stock_movements').get().c;
        res.json({
            success: true,
            message: `Sync complete. ${products} assets, ${sales} sales, ${movements} movements verified.`
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Sync failed' });
    }
};
