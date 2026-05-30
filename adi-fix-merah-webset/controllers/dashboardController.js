const { getUsers, getHistory, getSessions } = require('../config/database');
const { getAllSessions } = require('../config/whatsapp');

exports.index = (req, res) => {
  const users = getUsers();
  const history = getHistory();
  const sessions = getSessions();
  const waSessions = getAllSessions();

  const allUsers = Object.values(users);
  const totalUsers = allUsers.length;
  const premiumUsers = allUsers.filter(u => u.is_premium).length;
  const bannedUsers = allUsers.filter(u => u.is_banned).length;

  const allSessions = Object.values(sessions);
  const connectedSessions = Object.values(waSessions).filter(s => s.isConnected).length;

  const today = new Date().toDateString();
  const todayHistory = history.filter(h => new Date(h.created_at).toDateString() === today);

  const totalChecks = history.reduce((a, h) => a + (h.numbers_count || 0), 0);
  const todayChecks = todayHistory.reduce((a, h) => a + (h.numbers_count || 0), 0);
  const totalRegistered = history.reduce((a, h) => a + (h.registered_count || 0), 0);
  const totalNotReg = history.reduce((a, h) => a + (h.not_registered_count || 0), 0);

  const checksByType = {};
  history.forEach(h => {
    checksByType[h.type] = (checksByType[h.type] || 0) + 1;
  });

  const recentHistory = history.slice(0, 10);

  res.render('dashboard', {
    title: 'Dashboard - ADI FIX MERAH',
    stats: {
      totalUsers, premiumUsers, bannedUsers,
      totalSessions: allSessions.length,
      connectedSessions,
      totalChecks, todayChecks,
      totalRegistered, totalNotReg,
      checksByType
    },
    recentHistory,
    user: req.user
  });
};

exports.history = (req, res) => {
  const history = getHistory();
  const { type, page = 1 } = req.query;
  const limit = 20;

  let filtered = history;
  if (type) filtered = history.filter(h => h.type === type);

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const currentPage = parseInt(page);
  const items = filtered.slice((currentPage - 1) * limit, currentPage * limit);

  res.render('history', {
    title: 'History - ADI FIX MERAH',
    items,
    total,
    totalPages,
    currentPage,
    selectedType: type || '',
    user: req.user
  });
};
