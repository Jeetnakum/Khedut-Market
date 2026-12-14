const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const ALLOWED_FOLDERS = new Set(['crops', 'profiles', 'chat', 'docs']);

function resolveFolder(rawFolder) {
  const clean = String(rawFolder || 'crops').toLowerCase().trim();
  return ALLOWED_FOLDERS.has(clean) ? clean : 'crops';
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = resolveFolder(req.query.folder || req.body?.folder);
    const targetDir = path.join(UPLOAD_ROOT, folder);
    fs.mkdirSync(targetDir, { recursive: true });
    req._uploadFolder = folder;
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safePrefix = (req._uploadFolder || 'file').replace(/[^a-z0-9]/g, '');
    const unique = `${safePrefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, unique);
  },
});

const fileFilter = (req, file, cb) => {
  const folder = resolveFolder(req.query.folder || req.body?.folder);
  const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const docTypes = [...imageTypes, 'application/pdf'];

  const allowed = folder === 'docs' ? docTypes : imageTypes;
  if (allowed.includes(file.mimetype)) {
    return cb(null, true);
  }
  cb(new Error(folder === 'docs'
    ? 'Only JPG, PNG, WEBP, or PDF files are allowed'
    : 'Only JPG, PNG, or WEBP image files are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 5,
  },
});

module.exports = { upload };
