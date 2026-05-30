function formatPhone(number) {
  let num = String(number).replace(/\D/g, '');
  if (num.startsWith('0')) num = '62' + num.slice(1);
  if (!num.startsWith('62')) num = '62' + num;
  return num;
}

function toJid(number) {
  return formatPhone(number) + '@s.whatsapp.net';
}

function parseNumbers(text) {
  return text
    .split(/[\n,;\s]+/)
    .map(n => n.trim().replace(/\D/g, ''))
    .filter(n => n.length >= 9 && n.length <= 15)
    .map(n => formatPhone(n));
}

function formatDate(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

module.exports = { formatPhone, toJid, parseNumbers, formatDate, formatBytes };
