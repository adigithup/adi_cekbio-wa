const makeWASocket = require('@whiskeysockets/baileys').default;
const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const P = require('pino');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');

// Map: sessionId => { sock, isConnected, reconnectAttempts, qrString, phoneNumber, io }
const waSessions = new Map();

const MAX_RECONNECT = parseInt(process.env.MAX_RECONNECT_ATTEMPTS || '5');
const SESSIONS_DIR = path.join(__dirname, '../sessions');

if (!fs.existsSync(SESSIONS_DIR)) fs.mkdirSync(SESSIONS_DIR, { recursive: true });

async function startSession(sessionId, io) {
  if (!waSessions.has(sessionId)) {
    waSessions.set(sessionId, {
      sock: null,
      isConnected: false,
      reconnectAttempts: 0,
      qrString: null,
      phoneNumber: null
    });
  }

  const sess = waSessions.get(sessionId);
  if (sess.reconnectAttempts >= MAX_RECONNECT) {
    logger.warn(`[WA-${sessionId}] Max reconnect attempts reached`);
    return;
  }
  sess.reconnectAttempts++;

  const authDir = path.join(SESSIONS_DIR, sessionId);
  if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  sess.sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: P({ level: 'silent' }),
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 10000,
    browser: ['Ubuntu', 'Chrome', '20.0.04'],
    generateHighQualityLinkPreview: true
  });

  sess.sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      sess.qrString = qr;
      try {
        const qrDataUrl = await qrcode.toDataURL(qr, { width: 300, margin: 2 });
        sess.qrDataUrl = qrDataUrl;
        if (io) io.emit(`qr:${sessionId}`, { qr: qrDataUrl });
        logger.info(`[WA-${sessionId}] QR tersedia`);
      } catch (e) {
        logger.error(`[WA-${sessionId}] Gagal generate QR: ${e.message}`);
      }
      updateSessionStatus(sessionId, 'qr_pending');
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      sess.isConnected = false;
      updateSessionStatus(sessionId, 'disconnected');
      if (io) io.emit(`status:${sessionId}`, { status: 'disconnected' });

      if (shouldReconnect && sess.reconnectAttempts < MAX_RECONNECT) {
        logger.info(`[WA-${sessionId}] Reconnecting...`);
        setTimeout(() => startSession(sessionId, io), 5000);
      } else {
        if (!shouldReconnect) {
          // Hapus auth
          try { fs.rmSync(authDir, { recursive: true }); } catch {}
          sess.reconnectAttempts = 0;
          setTimeout(() => startSession(sessionId, io), 3000);
        }
      }
    } else if (connection === 'open') {
      sess.isConnected = true;
      sess.reconnectAttempts = 0;
      sess.qrString = null;
      sess.qrDataUrl = null;
      const jid = sess.sock.user?.id || '';
      sess.phoneNumber = jid.split(':')[0].replace('@s.whatsapp.net', '');
      updateSessionStatus(sessionId, 'connected', sess.phoneNumber);
      if (io) io.emit(`status:${sessionId}`, { status: 'connected', phoneNumber: sess.phoneNumber });
      logger.info(`[WA-${sessionId}] Connected: ${sess.phoneNumber}`);
    } else if (connection === 'connecting') {
      updateSessionStatus(sessionId, 'connecting');
      if (io) io.emit(`status:${sessionId}`, { status: 'connecting' });
    }
  });

  sess.sock.ev.on('creds.update', saveCreds);
}

function updateSessionStatus(sessionId, status, phoneNumber) {
  try {
    const { getSessions, saveSessions } = require('./database');
    const sessions = getSessions();
    if (sessions[sessionId]) {
      sessions[sessionId].status = status;
      sessions[sessionId].last_activity = new Date().toISOString();
      if (phoneNumber) sessions[sessionId].phone_number = phoneNumber;
      saveSessions(sessions);
    }
  } catch {}
}

function getSession(sessionId) {
  return waSessions.get(sessionId) || null;
}

function getActiveSock(sessionId) {
  const sess = waSessions.get(sessionId);
  if (sess && sess.isConnected && sess.sock) return sess.sock;
  return null;
}

function disconnectSession(sessionId) {
  const sess = waSessions.get(sessionId);
  if (sess && sess.sock) {
    try { sess.sock.end(); } catch {}
    waSessions.delete(sessionId);
  }
  const authDir = path.join(SESSIONS_DIR, sessionId);
  try { if (fs.existsSync(authDir)) fs.rmSync(authDir, { recursive: true }); } catch {}
}

function getAllSessions() {
  const result = {};
  waSessions.forEach((v, k) => {
    result[k] = {
      isConnected: v.isConnected,
      phoneNumber: v.phoneNumber,
      reconnectAttempts: v.reconnectAttempts,
      hasQr: !!v.qrDataUrl
    };
  });
  return result;
}

async function checkMetaBusiness(sock, jid) {
  try {
    const bp = await sock.getBusinessProfile(jid);
    return bp ? { isBusiness: true, businessData: bp } : { isBusiness: false };
  } catch {
    return { isBusiness: false };
  }
}

module.exports = {
  waSessions,
  startSession,
  getSession,
  getActiveSock,
  disconnectSession,
  getAllSessions,
  checkMetaBusiness
};
