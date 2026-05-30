const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '../database');

const DB_FILES = {
  users:    path.join(DB_DIR, 'users.json'),
  sessions: path.join(DB_DIR, 'sessions.json'),
  history:  path.join(DB_DIR, 'history.json'),
  settings: path.join(DB_DIR, 'settings.json'),
  mt_texts: path.join(DB_DIR, 'mt_texts.json'),
  premium:  path.join(DB_DIR, 'premium.json'),
};

function readDb(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeDb(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function initDbFile(filePath, defaultData) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf8');
  }
}

function initAllDb() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

  initDbFile(DB_FILES.users, {});
  initDbFile(DB_FILES.sessions, {});
  initDbFile(DB_FILES.history, []);
  initDbFile(DB_FILES.settings, {
    check_delay: 1000,
    cooldown_duration: 60000,
    global_cooldown: 0,
    active_mt_id: null,
    active_email_id: null,
    max_reconnect_attempts: 5,
    auto_backup: true
  });
  initDbFile(DB_FILES.mt_texts, [
    { id: 1, name: 'Template Banding 1', content: 'Halo, saya ingin mengajukan banding untuk nomor +{NUMBER}. Nama saya {NAME}.' },
    { id: 2, name: 'Template Banding 2', content: 'Kepada Tim WhatsApp, mohon dibantu untuk mengembalikan akses nomor +{NUMBER} atas nama {NAME}.' }
  ]);
  initDbFile(DB_FILES.premium, []);

  // Buat admin default jika belum ada
  const users = readDb(DB_FILES.users);
  if (Object.keys(users).length === 0) {
    const bcrypt = require('bcryptjs');
    const { v4: uuidv4 } = require('uuid');
    const adminId = uuidv4();
    users[adminId] = {
      id: adminId,
      email: 'admin@admin.com',
      username: 'admin',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      is_premium: true,
      is_banned: false,
      fix_limit: 999,
      referral_points: 0,
      created_at: new Date().toISOString(),
      last_login: null
    };
    writeDb(DB_FILES.users, users);
  }
}

// Helper functions
function getUsers()           { return readDb(DB_FILES.users) || {}; }
function saveUsers(d)         { writeDb(DB_FILES.users, d); }
function getSessions()        { return readDb(DB_FILES.sessions) || {}; }
function saveSessions(d)      { writeDb(DB_FILES.sessions, d); }
function getHistory()         { return readDb(DB_FILES.history) || []; }
function saveHistory(d)       { writeDb(DB_FILES.history, d); }
function getSettings()        { return readDb(DB_FILES.settings) || {}; }
function saveSettings(d)      { writeDb(DB_FILES.settings, d); }
function getMtTexts()         { return readDb(DB_FILES.mt_texts) || []; }
function saveMtTexts(d)       { writeDb(DB_FILES.mt_texts, d); }
function getPremium()         { return readDb(DB_FILES.premium) || []; }
function savePremium(d)       { writeDb(DB_FILES.premium, d); }

function getUserById(id) {
  const users = getUsers();
  return users[id] || null;
}

function getUserByEmail(email) {
  const users = getUsers();
  return Object.values(users).find(u => u.email === email) || null;
}

function saveUser(user) {
  const users = getUsers();
  users[user.id] = user;
  saveUsers(users);
}

function addHistory(entry) {
  const history = getHistory();
  history.unshift(entry);
  if (history.length > 1000) history.splice(1000);
  saveHistory(history);
}

module.exports = {
  DB_FILES,
  readDb, writeDb, initAllDb,
  getUsers, saveUsers, getUserById, getUserByEmail, saveUser,
  getSessions, saveSessions,
  getHistory, saveHistory, addHistory,
  getSettings, saveSettings,
  getMtTexts, saveMtTexts,
  getPremium, savePremium
};
