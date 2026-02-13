const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const expressLayouts = require('express-ejs-layouts');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security & Optimization
app.use(helmet({
    contentSecurityPolicy: false,
}));
app.use(compression());
app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(expressLayouts);

// EJS Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'partials/layout');

// Routes
const indexRoutes = require('./routes/index');
app.use('/', indexRoutes);

// Database Initialization
require('./db/index');

// 404 Handler
app.use((req, res) => {
    res.status(404).render('404', {
        title: '404 — Not Found',
        url: req.originalUrl,
        layout: false
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', {
        title: 'System Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong on our end.',
        layout: false
    });
});

app.listen(PORT, () => {
    console.log(`InventiSync running at http://localhost:${PORT}`);
});
