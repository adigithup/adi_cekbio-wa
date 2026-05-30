const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const EXPORTS_DIR = path.join(__dirname, '../exports');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function exportTxt(results, filename) {
  ensureDir(path.join(EXPORTS_DIR, 'txt'));
  const lines = [];
  lines.push('=== HASIL CEK ADI FIX MERAH WEBSET ===');
  lines.push(`Tanggal: ${new Date().toLocaleString('id-ID')}`);
  lines.push(`Total: ${results.length}`);
  lines.push('');

  const registered = results.filter(r => r.registered);
  const notReg = results.filter(r => !r.registered);

  lines.push(`✅ Terdaftar: ${registered.length}`);
  lines.push(`❌ Tidak Terdaftar: ${notReg.length}`);
  lines.push('');
  lines.push('--- TERDAFTAR ---');
  registered.forEach(r => lines.push(r.number));
  lines.push('');
  lines.push('--- TIDAK TERDAFTAR ---');
  notReg.forEach(r => lines.push(r.number));

  const filePath = path.join(EXPORTS_DIR, 'txt', filename + '.txt');
  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  return filePath;
}

function exportCsv(results, filename) {
  ensureDir(path.join(EXPORTS_DIR, 'csv'));
  const header = 'Nomor,Terdaftar,Bio,Bisnis,Repe,Anti Jam %';
  const rows = results.map(r =>
    `${r.number},${r.registered ? 'Ya' : 'Tidak'},"${r.bio || ''}",${r.isBusiness ? 'Ya' : 'Tidak'},${r.isRepe ? 'Ya' : 'Tidak'},${r.antiJamPercentage || 0}`
  );
  const filePath = path.join(EXPORTS_DIR, 'csv', filename + '.csv');
  fs.writeFileSync(filePath, [header, ...rows].join('\n'), 'utf8');
  return filePath;
}

function exportXlsx(results, filename) {
  ensureDir(path.join(EXPORTS_DIR, 'xlsx'));
  const data = results.map(r => ({
    Nomor: r.number,
    Terdaftar: r.registered ? 'Ya' : 'Tidak',
    Bio: r.bio || '',
    Bisnis: r.isBusiness ? 'Ya' : 'Tidak',
    Repe: r.isRepe ? 'Ya' : 'Tidak',
    'Anti Jam %': r.antiJamPercentage || 0
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Hasil');
  const filePath = path.join(EXPORTS_DIR, 'xlsx', filename + '.xlsx');
  XLSX.writeFile(wb, filePath);
  return filePath;
}

module.exports = { exportTxt, exportCsv, exportXlsx };
