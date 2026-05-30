const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '../uploads');

function getStorage(subDir) {
  const dir = path.join(UPLOAD_DIR, subDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, unique + path.extname(file.originalname));
    }
  });
}

const uploadTxt = multer({
  storage: getStorage('txt'),
  fileFilter: (req, file, cb) => {
    const ok = ['.txt'].includes(path.extname(file.originalname).toLowerCase());
    cb(null, ok);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

const uploadCsv = multer({
  storage: getStorage('csv'),
  fileFilter: (req, file, cb) => {
    const ok = ['.csv'].includes(path.extname(file.originalname).toLowerCase());
    cb(null, ok);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

const uploadXlsx = multer({
  storage: getStorage('xlsx'),
  fileFilter: (req, file, cb) => {
    const ok = ['.xlsx', '.xls'].includes(path.extname(file.originalname).toLowerCase());
    cb(null, ok);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

const uploadAny = multer({
  storage: getStorage('txt'),
  fileFilter: (req, file, cb) => {
    const ok = ['.txt', '.csv', '.xlsx', '.xls'].includes(path.extname(file.originalname).toLowerCase());
    cb(null, ok);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

module.exports = { uploadTxt, uploadCsv, uploadXlsx, uploadAny };
