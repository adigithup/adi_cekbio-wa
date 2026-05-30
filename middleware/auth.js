const { getUserById } = require('../config/database');

function requireLogin(req, res, next) {
  if (req.session && req.session.userId) {
    const user = getUserById(req.session.userId);
    if (user && !user.is_banned) {
      req.user = user;
      res.locals.user = user;
      return next();
    }
  }
  req.flash('error', 'Silakan login terlebih dahulu.');
  res.redirect('/login');
}

function requireAdmin(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role === 'admin') return next();
    req.flash('error', 'Akses ditolak. Hanya admin yang diizinkan.');
    res.redirect('/dashboard');
  });
}

function requirePremium(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role === 'admin' || req.user.is_premium) return next();
    req.flash('error', 'Fitur ini hanya untuk pengguna Premium.');
    res.redirect('/dashboard');
  });
}

function redirectIfLoggedIn(req, res, next) {
  if (req.session && req.session.userId) return res.redirect('/dashboard');
  next();
}

module.exports = { requireLogin, requireAdmin, requirePremium, redirectIfLoggedIn };
