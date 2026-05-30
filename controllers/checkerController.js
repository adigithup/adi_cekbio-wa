const { v4: uuidv4 } = require('uuid');
const { parseNumbers } = require('../utils/formatter');
const { checkBulk, checkRepeBulk } = require('../utils/checker');
const { isRepeNumber, getRepePercentage } = require('../utils/repe');
const { exportTxt, exportCsv, exportXlsx } = require('../utils/export');
const { addHistory } = require('../config/database');
const { getSessions } = require('../config/database');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');

function getSessOptions(req) {
  const sessions = getSessions();
  return Object.values(sessions).filter(s => s.status === 'connected');
}

exports.cekBioPage = (req, res) => {
  res.render('cekbio', { title: 'Cek Bio - ADI FIX MERAH', sessions: getSessOptions(req), results: null, stats: null });
};

exports.cekNomorPage = (req, res) => {
  res.render('ceknomor', { title: 'Cek Nomor - ADI FIX MERAH', sessions: getSessOptions(req), results: null, stats: null });
};

exports.cekRepePage = (req, res) => {
  res.render('cekrepe', { title: 'Cek Repe - ADI FIX MERAH', results: null, stats: null });
};

exports.doCheck = async (req, res, type) => {
  const { numbers_text, session_id } = req.body;
  let numbers = [];

  // Cek apakah ada file upload
  if (req.files && req.files.file) {
    const file = req.files.file;
    const ext = path.extname(file.name).toLowerCase();
    if (ext === '.txt') {
      numbers = parseNumbers(fs.readFileSync(file.tempFilePath, 'utf8'));
    } else if (ext === '.csv') {
      const content = fs.readFileSync(file.tempFilePath, 'utf8');
      numbers = parseNumbers(content);
    } else if (ext === '.xlsx' || ext === '.xls') {
      const wb = XLSX.readFile(file.tempFilePath);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_txt(ws);
      numbers = parseNumbers(data);
    }
  } else if (numbers_text) {
    numbers = parseNumbers(numbers_text);
  }

  if (numbers.length === 0) {
    req.flash('error', 'Tidak ada nomor yang valid untuk dicek.');
    return res.redirect(`/checker/${type}`);
  }

  let results = [];
  const io = req.app.get('io');

  try {
    if (type === 'repe') {
      results = await checkRepeBulk(numbers);
    } else {
      if (!session_id) {
        req.flash('error', 'Pilih session WhatsApp terlebih dahulu.');
        return res.redirect(`/checker/${type}`);
      }
      results = await checkBulk(session_id, numbers, (done, total, latest) => {
        if (io) io.emit('checker:progress', { done, total, type });
      });
    }

    const registered = results.filter(r => r.registered).length;
    const notReg = results.filter(r => !r.registered).length;
    const withBio = results.filter(r => r.bio).length;

    // Simpan ke history
    const histEntry = {
      id: uuidv4(),
      type,
      numbers_count: numbers.length,
      registered_count: registered,
      not_registered_count: notReg,
      user_id: req.user.id,
      username: req.user.username,
      session_name: session_id || null,
      results_data: results,
      created_at: new Date().toISOString()
    };
    addHistory(histEntry);

    const stats = { total: numbers.length, registered, notReg, withBio };
    const views = { bio: 'cekbio', registered: 'ceknomor', repe: 'cekrepe', meta: 'cekbio' };

    res.render(views[type] || 'cekbio', {
      title: `Hasil Cek ${type} - ADI FIX MERAH`,
      sessions: getSessOptions(req),
      results,
      stats,
      historyId: histEntry.id
    });
  } catch (err) {
    logger.error(`Check error: ${err.message}`);
    req.flash('error', `Error: ${err.message}`);
    res.redirect(`/checker/${type}`);
  }
};

exports.exportResult = (req, res) => {
  const { id, format } = req.params;
  const { getHistory } = require('../config/database');
  const history = getHistory();
  const entry = history.find(h => h.id === id);
  if (!entry || !entry.results_data) {
    req.flash('error', 'Data hasil tidak ditemukan.');
    return res.redirect('/history');
  }
  const filename = `hasil_${entry.type}_${Date.now()}`;
  let filePath;
  try {
    if (format === 'txt') filePath = exportTxt(entry.results_data, filename);
    else if (format === 'csv') filePath = exportCsv(entry.results_data, filename);
    else if (format === 'xlsx') filePath = exportXlsx(entry.results_data, filename);
    else return res.status(400).send('Format tidak valid');
    res.download(filePath);
  } catch (e) {
    res.status(500).send('Gagal export: ' + e.message);
  }
};
