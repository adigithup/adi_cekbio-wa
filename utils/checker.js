const { getActiveSock, checkMetaBusiness } = require('../config/whatsapp');
const { toJid } = require('./formatter');
const { isRepeNumber, getRepePercentage, getJamPercentage } = require('./repe');
const { getCheckDelay } = require('../config/settings');
const { logger } = require('./logger');

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function checkNumber(sock, number) {
  const jid = toJid(number);
  try {
    const [result] = await sock.onWhatsApp(jid);
    if (!result || !result.exists) return { number, registered: false };

    let bio = null, bioSetAt = null, isBusiness = false;
    try {
      const status = await sock.fetchStatus(jid);
      bio = status?.status || null;
      bioSetAt = status?.setAt ? new Date(status.setAt * 1000).toISOString() : null;
    } catch {}

    try {
      const meta = await checkMetaBusiness(sock, jid);
      isBusiness = meta.isBusiness;
    } catch {}

    return {
      number,
      registered: true,
      bio,
      bioSetAt,
      isBusiness,
      isRepe: isRepeNumber(number),
      antiJamPercentage: getJamPercentage(bio, bioSetAt, isBusiness),
      repePercentage: getRepePercentage(number)
    };
  } catch (e) {
    logger.error(`checkNumber error ${number}: ${e.message}`);
    return { number, registered: false, error: e.message };
  }
}

async function checkBulk(sessionId, numbers, onProgress) {
  const sock = getActiveSock(sessionId);
  if (!sock) throw new Error('Session tidak aktif atau tidak terhubung');

  const delay = getCheckDelay();
  const results = [];

  for (let i = 0; i < numbers.length; i++) {
    const result = await checkNumber(sock, numbers[i]);
    results.push(result);
    if (onProgress) onProgress(i + 1, numbers.length, result);
    if (i < numbers.length - 1) await sleep(delay);
  }
  return results;
}

async function checkRepeBulk(numbers) {
  return numbers.map(n => ({
    number: n,
    isRepe: isRepeNumber(n),
    repePercentage: getRepePercentage(n)
  }));
}

module.exports = { checkNumber, checkBulk, checkRepeBulk };
