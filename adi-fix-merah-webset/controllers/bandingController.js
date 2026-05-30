const { v4: uuidv4 } = require('uuid');
const { getMtTexts, getSettings, getSessions, addHistory } = require('../config/database');
const { getActiveSock } = require('../config/whatsapp');
const { parseNumbers, toJid } = require('../utils/formatter');
const { logger } = require('../utils/logger');

function getRandomName() {
  const names = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko', 'Fani', 'Galih', 'Hana'];
  return names[Math.floor(Math.random() * names.length)];
}

function applyTemplate(template, number, name) {
  return template
    .replace(/{NUMBER}/g, number)
    .replace(/{NAME}/g, name)
    .replace(/\+NUMBER/g, '+' + number)
    .replace(/\(NAME\)/g, name);
}

exports.bandingPage = (req, res) => {
  const templates = getMtTexts();
  const sessions = Object.values(getSessions()).filter(s => s.status === 'connected');
  res.render('banding', {
    title: 'Banding - ADI FIX MERAH',
    templates,
    sessions,
    results: null,
    stats: null
  });
};

exports.sendBanding = async (req, res) => {
  const { numbers_text, template_id, session_id, delay_ms } = req.body;
  const numbers = parseNumbers(numbers_text || '');

  if (numbers.length === 0) {
    req.flash('error', 'Tidak ada nomor yang valid.');
    return res.redirect('/banding');
  }

  const templates = getMtTexts();
  const template = templates.find(t => String(t.id) === String(template_id));
  if (!template) {
    req.flash('error', 'Template tidak ditemukan.');
    return res.redirect('/banding');
  }

  const sock = getActiveSock(session_id);
  const delay = parseInt(delay_ms || '2000');
  const results = [];
  let sent = 0, failed = 0;

  // Nomor target banding: support@whatsapp.com
  const TARGET_JID = 'support@whatsapp.com';

  for (const number of numbers) {
    const name = getRandomName();
    const msg = applyTemplate(template.content, number, name);
    try {
      if (sock) {
        await sock.sendMessage(TARGET_JID, { text: msg });
      }
      results.push({ number, status: 'terkirim', message: msg });
      sent++;
    } catch (e) {
      results.push({ number, status: 'gagal', error: e.message });
      failed++;
    }
    if (delay > 0) await new Promise(r => setTimeout(r, delay));
  }

  const histEntry = {
    id: uuidv4(),
    type: 'banding',
    numbers_count: numbers.length,
    registered_count: sent,
    not_registered_count: failed,
    user_id: req.user.id,
    username: req.user.username,
    session_name: session_id,
    results_data: results,
    created_at: new Date().toISOString()
  };
  addHistory(histEntry);

  res.render('banding', {
    title: 'Hasil Banding - ADI FIX MERAH',
    templates: getMtTexts(),
    sessions: Object.values(getSessions()).filter(s => s.status === 'connected'),
    results,
    stats: { total: numbers.length, sent, failed }
  });
};

exports.templatesPage = (req, res) => {
  const templates = getMtTexts();
  res.render('settings', {
    title: 'Template Banding - ADI FIX MERAH',
    templates,
    activeTab: 'templates',
    settings: getSettings(),
    user: req.user
  });
};
