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
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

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

// Session Configuration
app.use(session({
    store: new SQLiteStore({ db: 'sessions.db', dir: './db' }),
    secret: process.env.SESSION_SECRET || 'your_secret_key_change_this',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 } // 1 week
}));

const userService = require('./services/userService');

// Make user available to all templates if logged in
app.use((req, res, next) => {
    if (req.session.userId) {
        const user = userService.findById(req.session.userId);
        res.locals.currentUser = user;
        res.locals.user = req.session.userId; // Keep for backward compatibility if needed
    } else {
        res.locals.currentUser = null;
        res.locals.user = null;
    }
    next();
});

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
