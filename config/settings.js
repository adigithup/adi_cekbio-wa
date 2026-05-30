const { getSettings, saveSettings } = require('./database');

function getSetting(key, defaultVal) {
  const s = getSettings();
  return s[key] !== undefined ? s[key] : defaultVal;
}

function setSetting(key, value) {
  const s = getSettings();
  s[key] = value;
  saveSettings(s);
}

function getCheckDelay()   { return getSetting('check_delay', 1000); }
function getCooldown()     { return getSetting('cooldown_duration', 60000); }
function getMaxReconnect() { return getSetting('max_reconnect_attempts', 5); }
function getAutoBackup()   { return getSetting('auto_backup', true); }
function getActiveMtId()   { return getSetting('active_mt_id', null); }
function getActiveEmailId(){ return getSetting('active_email_id', null); }

module.exports = {
  getSetting, setSetting,
  getCheckDelay, getCooldown, getMaxReconnect,
  getAutoBackup, getActiveMtId, getActiveEmailId
};
