function isRepeNumber(number) {
  const s = String(number);
  if (/(\d)\1{2,}/.test(s)) return true;
  const d = s.split('').map(Number);
  let up = true, down = true;
  for (let i = 1; i < d.length; i++) {
    if (d[i] !== d[i - 1] + 1) up = false;
    if (d[i] !== d[i - 1] - 1) down = false;
  }
  if (up || down) return true;
  if (s === s.split('').reverse().join('')) return true;
  if (s.length % 2 === 0 && s.slice(0, s.length / 2) === s.slice(s.length / 2)) return true;
  return false;
}

function getRepePercentage(number) {
  const s = String(number);
  if (isRepeNumber(number)) return 99;
  if (/(\d)\1{3,}/.test(s)) return 95;
  if (/(\d)\1{2,}/.test(s)) return 90;
  const d = s.split('').map(Number);
  let up = true, down = true;
  for (let i = 1; i < d.length; i++) {
    if (d[i] !== d[i - 1] + 1) up = false;
    if (d[i] !== d[i - 1] - 1) down = false;
  }
  if (up || down) return 85;
  if (s.length >= 6 && s.length % 2 === 0 && s.slice(0, s.length / 2) === s.slice(s.length / 2)) return 80;
  return Math.floor(Math.random() * 30) + 10;
}

function getJamPercentage(bio, setAt, isBusiness) {
  let base = 50;
  if (bio && bio.length > 0) {
    if (bio.length > 100) base -= 20;
    else if (bio.length > 50) base -= 15;
    else if (bio.length > 20) base -= 10;
    else base -= 5;
  } else {
    base += 15;
  }
  if (setAt) {
    const diff = Math.ceil(Math.abs(new Date() - new Date(setAt)) / 86400000);
    if (diff < 30) base -= 20;
    else if (diff < 90) base -= 10;
    else if (diff > 730) base += 25;
    else if (diff > 365) base += 15;
  }
  if (isBusiness) base -= 10;
  return Math.max(5, Math.min(95, base));
}

function createProgressBar(current, total, length = 10) {
  const filled = Math.round(length * (current / total));
  return '█'.repeat(filled) + '░'.repeat(length - filled);
}

module.exports = { isRepeNumber, getRepePercentage, getJamPercentage, createProgressBar };
