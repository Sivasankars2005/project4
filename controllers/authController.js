const userService = require('../services/userService');
const bcrypt = require('bcrypt');
const db = require('../db');

exports.getLogin = (req, res) => {
    res.render('login', { layout: false, error: null });
};

exports.getRegister = (req, res) => {
    res.render('register', { layout: false, error: null });
};

exports.getForgotPassword = (req, res) => {
    res.render('forgot-password', { layout: false, message: null });
};

exports.postLogin = async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = userService.findByUsername(username);

        if (!user || !(await userService.verifyPassword(user, password))) {
            return res.render('login', { layout: false, error: 'Invalid username or password.' });
        }

        req.session.userId = user.id;
        req.session.save(() => {
            res.redirect('/dashboard');
        });

    } catch (err) {
        console.error('Login Error:', err);
        res.render('login', { layout: false, error: 'An error occurred. Please try again.' });
    }
};

exports.postRegister = async (req, res) => {
    try {
        const { username, email, password, confirmPassword } = req.body;

        if (password !== confirmPassword) {
            return res.render('register', {
                layout: false,
                error: 'Passwords do not match.',
                formData: req.body
            });
        }

        await userService.create({ username, email, password });
        res.redirect('/login');

    } catch (err) {
        // If user already exists (likely created by previous request/double-click), just redirect to login
        if (err.message.includes('UNIQUE constraint failed') || err.message === 'Username or email already exists.') {
            console.log('User exists (duplicate registration attempt), creating login redirect...');
            return res.redirect('/login');
        }
        console.error('Register Error:', err);
        res.render('register', {
            layout: false,
            error: 'Registration failed. Please try again.',
            formData: req.body
        });
    }
};

exports.postForgotPassword = (req, res) => {
    // Stub implementation
    res.render('forgot-password', { layout: false, message: 'If an account exists for that email, a reset link has been sent.' });
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
};
