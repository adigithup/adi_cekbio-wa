const router = require('express').Router();
const { getUsers, getHistory, getSessions, getSettings, saveSettings, getMtTexts, saveMtTexts, saveUser, getUserById } = require('../config/database');
const { getAllSessions, getSession } = require('../config/whatsapp');
const { requireLogin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');
const { v4: uuidv4 } = require('uuid');

router.use(loadUser);
router.use(requireLogin);

// Dashboard stats
router.get('/stats', (req, res) => {
  const users = Object.values(getUsers());
  const history = getHistory();
  const waSess = getAllSessions();
  const today = new Date().toDateString();
  res.json({
    totalUsers: users.length,
    premiumUsers: users.filter(u => u.is_premium).length,
    activeSessionsCount: Object.values(waSess).filter(s => s.isConnected).length,
    totalChecks: history.length,
    todayChecks: history.filter(h => new Date(h.created_at).toDateString() === today).length,
    totalBanding: history.filter(h => h.type === 'banding').length
  });
});

// Sessions
router.get('/sessions', (req, res) => {
  const dbSess = getSessions();
  const waSess = getAllSessions();
  const result = Object.values(dbSess).map(s => ({
    ...s,
    isConnected: waSess[s.id]?.isConnected || false
  }));
  res.json(result);
});

router.get('/sessions/:id/qr', (req, res) => {
  const sess = getSession(req.params.id);
  if (!sess) return res.json({ qr: null, status: 'not_found' });
  res.json({ qr: sess.qrDataUrl || null, status: sess.isConnected ? 'connected' : 'disconnected' });
});

// Settings
router.get('/settings', (req, res) => res.json(getSettings()));
router.post('/settings', (req, res) => {
  const settings = getSettings();
  Object.assign(settings, req.body);
  saveSettings(settings);
  res.json({ success: true, settings });
});

// Templates
router.get('/templates', (req, res) => res.json(getMtTexts()));
router.post('/templates', (req, res) => {
  const templates = getMtTexts();
  const { name, content } = req.body;
  const id = templates.length ? Math.max(...templates.map(t => t.id)) + 1 : 1;
  templates.push({ id, name, content });
  saveMtTexts(templates);
  res.json({ success: true, id });
});
router.delete('/templates/:id', (req, res) => {
  let templates = getMtTexts();
  templates = templates.filter(t => String(t.id) !== String(req.params.id));
  saveMtTexts(templates);
  res.json({ success: true });
});

// Users (admin only)
router.get('/users', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const users = Object.values(getUsers()).map(u => ({ ...u, password: undefined }));
  res.json(users);
});
router.post('/users/:id/toggle-ban', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User tidak ditemukan' });
  user.is_banned = !user.is_banned;
  saveUser(user);
  res.json({ success: true, is_banned: user.is_banned });
});
router.post('/users/:id/toggle-premium', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User tidak ditemukan' });
  user.is_premium = !user.is_premium;
  saveUser(user);
  res.json({ success: true, is_premium: user.is_premium });
});

// History
router.get('/history', (req, res) => {
  const history = getHistory();
  const { type, limit = 50, offset = 0 } = req.query;
  let filtered = history;
  if (type) filtered = history.filter(h => h.type === type);
  res.json({
    total: filtered.length,
    items: filtered.slice(parseInt(offset), parseInt(offset) + parseInt(limit))
  });
});

module.exports = router;
