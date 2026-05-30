const { v4: uuidv4 } = require('uuid');
const { getSessions, saveSessions } = require('../config/database');
const { startSession, getSession, disconnectSession, getAllSessions } = require('../config/whatsapp');
const { logger } = require('../utils/logger');

exports.index = (req, res) => {
  const dbSessions = getSessions();
  const waSessions = getAllSessions();

  const sessions = Object.values(dbSessions).map(s => ({
    ...s,
    runtime: waSessions[s.id] || { isConnected: false }
  }));

  res.render('whatsapp', {
    title: 'WhatsApp Sessions - ADI FIX MERAH',
    sessions,
    user: req.user
  });
};

exports.createSession = async (req, res) => {
  const { name } = req.body;
  if (!name) {
    req.flash('error', 'Nama session wajib diisi.');
    return res.redirect('/whatsapp');
  }

  const id = 'auth_' + Date.now();
  const sessions = getSessions();
  sessions[id] = {
    id,
    name: name.trim(),
    user_id: req.user.id,
    phone_number: null,
    status: 'connecting',
    created_at: new Date().toISOString(),
    last_activity: new Date().toISOString()
  };
  saveSessions(sessions);

  const io = req.app.get('io');
  await startSession(id, io);

  req.flash('success', `Session "${name}" berhasil dibuat. Scan QR code untuk menghubungkan.`);
  res.redirect('/whatsapp');
};

exports.getQR = (req, res) => {
  const { id } = req.params;
  const sess = getSession(id);
  if (!sess) return res.json({ success: false, message: 'Session tidak ditemukan' });
  res.json({
    success: true,
    qr: sess.qrDataUrl || null,
    status: sess.isConnected ? 'connected' : 'disconnected',
    hasQr: !!sess.qrDataUrl
  });
};

exports.reconnect = async (req, res) => {
  const { id } = req.params;
  const sessions = getSessions();
  if (!sessions[id]) {
    req.flash('error', 'Session tidak ditemukan.');
    return res.redirect('/whatsapp');
  }
  sessions[id].status = 'connecting';
  saveSessions(sessions);
  const io = req.app.get('io');
  await startSession(id, io);
  req.flash('success', 'Session sedang terhubung ulang...');
  res.redirect('/whatsapp');
};

exports.deleteSession = (req, res) => {
  const { id } = req.params;
  const sessions = getSessions();
  if (!sessions[id]) {
    req.flash('error', 'Session tidak ditemukan.');
    return res.redirect('/whatsapp');
  }
  disconnectSession(id);
  delete sessions[id];
  saveSessions(sessions);
  req.flash('success', 'Session berhasil dihapus.');
  res.redirect('/whatsapp');
};

exports.status = (req, res) => {
  const { id } = req.params;
  const sess = getSession(id);
  const sessions = getSessions();
  const dbSess = sessions[id];
  res.json({
    id,
    status: dbSess?.status || 'disconnected',
    isConnected: sess?.isConnected || false,
    phoneNumber: sess?.phoneNumber || dbSess?.phone_number || null
  });
};
