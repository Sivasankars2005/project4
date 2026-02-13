const productService = require('../services/productService');
const stockService = require('../services/stockService');

exports.getInventory = (req, res) => {
    try {
        const userId = req.session.userId;
        const search = req.query.search || '';
        const category = req.query.category || '';
        console.log(`[Inventory] Fetching products for User ${userId}. Search: "${search}", Category: "${category}"`);

        const products = productService.getAll(search, category, userId);
        const categories = productService.getCategories(userId);
        console.log(`[Inventory] Found ${products.length} products`);

        res.render('inventory', {
            title: 'Asset Management',
            products,
            categories,
            currentSearch: search,
            currentCategory: category,
            activePage: 'inventory'
        });
    } catch (err) {
        console.error('Inventory Error:', err);
        res.status(500).render('error', { title: 'Error', message: 'Failed to load inventory.', layout: false });
    }
};

exports.addProduct = (req, res) => {
    try {
        const userId = req.session.userId;
        const { name, sku, category, price, stock, min_stock, description } = req.body;
        productService.create({ name, sku, category, price: parseFloat(price), stock: parseInt(stock), min_stock: parseInt(min_stock) || 10, description }, userId);
        res.redirect('/inventory');
    } catch (err) {
        console.error('Add Product Error:', err);
        res.status(400).redirect('/inventory');
    }
};

exports.editProduct = (req, res) => {
    try {
        const userId = req.session.userId;
        const { id, name, category, price, min_stock, description } = req.body;
        productService.update({ id, name, category, price: parseFloat(price), min_stock: parseInt(min_stock), description }, userId);
        res.json({ success: true, message: 'Product updated successfully.' });
    } catch (err) {
        console.error('Edit Product Error:', err);
        res.status(400).json({ success: false, message: err.message });
    }
};

exports.sellProduct = (req, res) => {
    try {
        const userId = req.session.userId;
        const { id, quantity } = req.body;
        // Hard-cast to integers to prevent string issues
        const pId = parseInt(id, 10);
        const qty = parseInt(quantity, 10);

        if (isNaN(pId) || isNaN(qty)) {
            throw new Error("Invalid ID or Quantity");
        }

        const result = stockService.recordSale(pId, qty, userId);
        res.json({ success: true, message: `Sold ${quantity} units of ${result.productName}`, newStock: result.newStock });
    } catch (err) {
        console.error('Sale Error:', err);
        res.status(400).json({ success: false, message: err.message });
    }
};

exports.updateStock = (req, res) => {
    try {
        const userId = req.session.userId;
        const { id, amount } = req.body;
        const type = amount > 0 ? 'restock' : 'remove';
        const result = stockService.adjustStock(parseInt(id), parseInt(amount), type, '', userId);
        res.json({ success: true, newStock: result.newStock, message: `Stock updated for ${result.productName}` });
    } catch (err) {
        console.error('Stock Update Error:', err);
        res.status(400).json({ success: false, message: err.message });
    }
};

exports.deleteProduct = (req, res) => {
    try {
        const userId = req.session.userId;
        const { id } = req.params;
        productService.delete(parseInt(id), userId);
        res.redirect('/inventory');
    } catch (err) {
        console.error('Delete Error:', err);
        res.status(500).redirect('/inventory');
    }
};
