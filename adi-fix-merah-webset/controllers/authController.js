const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getUsers, getUserByEmail, saveUser, getUserById } = require('../config/database');
const { logger } = require('../utils/logger');

// GET /login
exports.loginPage = (req, res) => {
  res.render('login', { title: 'Login - ADI FIX MERAH' });
};

// POST /login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    req.flash('error', 'Email dan password wajib diisi.');
    return res.redirect('/login');
  }
  const user = getUserByEmail(email.trim().toLowerCase());
  if (!user) {
    req.flash('error', 'Email atau password salah.');
    return res.redirect('/login');
  }
  if (user.is_banned) {
    req.flash('error', 'Akun Anda telah diblokir.');
    return res.redirect('/login');
  }
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    req.flash('error', 'Email atau password salah.');
    return res.redirect('/login');
  }
  user.last_login = new Date().toISOString();
  saveUser(user);
  req.session.userId = user.id;
  logger.info(`User login: ${user.email}`);
  res.redirect('/dashboard');
};

// GET /register
exports.registerPage = (req, res) => {
  res.render('register', { title: 'Register - ADI FIX MERAH' });
};

// POST /register
exports.register = async (req, res) => {
  const { email, username, password, confirm_password } = req.body;
  if (!email || !username || !password) {
    req.flash('error', 'Semua field wajib diisi.');
    return res.redirect('/register');
  }
  if (password !== confirm_password) {
    req.flash('error', 'Password tidak cocok.');
    return res.redirect('/register');
  }
  if (password.length < 6) {
    req.flash('error', 'Password minimal 6 karakter.');
    return res.redirect('/register');
  }
  const existing = getUserByEmail(email.trim().toLowerCase());
  if (existing) {
    req.flash('error', 'Email sudah terdaftar.');
    return res.redirect('/register');
  }
  const id = uuidv4();
  const hashed = await bcrypt.hash(password, 10);
  const newUser = {
    id,
    email: email.trim().toLowerCase(),
    username: username.trim(),
    password: hashed,
    role: 'user',
    is_premium: false,
    is_banned: false,
    fix_limit: 10,
    referral_points: 0,
    created_at: new Date().toISOString(),
    last_login: null
  };
  saveUser(newUser);
  req.session.userId = id;
  logger.info(`New user registered: ${email}`);
  req.flash('success', 'Akun berhasil dibuat!');
  res.redirect('/dashboard');
};

// POST /logout
exports.logout = (req, res) => {
  req.session.destroy();
  res.redirect('/login');
};

// GET /profile
exports.profilePage = (req, res) => {
  res.render('profile', { title: 'Profil - ADI FIX MERAH', user: req.user });
};

// POST /profile/update
exports.updateProfile = async (req, res) => {
  const { username, new_password, confirm_password } = req.body;
  const user = req.user;
  if (username) user.username = username.trim();
  if (new_password) {
    if (new_password !== confirm_password) {
      req.flash('error', 'Password baru tidak cocok.');
      return res.redirect('/profile');
    }
    user.password = await bcrypt.hash(new_password, 10);
  }
  saveUser(user);
  req.flash('success', 'Profil berhasil diperbarui.');
  res.redirect('/profile');
};
