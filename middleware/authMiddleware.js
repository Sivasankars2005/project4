module.exports = (req, res, next) => {
    if (req.session && req.session.userId) {
        return next();
    }
    // If user tries to access internal pages without login, redirect to login
    return res.redirect('/login');
};
