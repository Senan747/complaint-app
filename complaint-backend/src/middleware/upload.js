const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

const UPLOAD_DIR = path.join(__dirname, "../../uploads");

// Create the directory synchronously at module load time so the first upload
// doesn't race against a missing directory.
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Both checks must pass — MIME (client-supplied) AND extension
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

const MIME_TO_EXT = {
  "image/jpeg": new Set([".jpg", ".jpeg"]),
  "image/png": new Set([".png"]),
  "image/webp": new Set([".webp"]),
  "image/gif": new Set([".gif"]),
  "application/pdf": new Set([".pdf"]),
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  // UUID filename — prevents path traversal and guessing
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const mime = file.mimetype;
  const ext = path.extname(file.originalname).toLowerCase();

  if (!ALLOWED_MIME.has(mime)) {
    return cb(
      new multer.MulterError(
        "LIMIT_UNEXPECTED_FILE",
        "Only JPEG, PNG, WebP, GIF and PDF files are allowed",
      ),
    );
  }

  // Extension must match declared MIME type (catches renamed executables)
  if (!MIME_TO_EXT[mime]?.has(ext)) {
    return cb(
      new multer.MulterError(
        "LIMIT_UNEXPECTED_FILE",
        `File extension '${ext}' does not match content type '${mime}'`,
      ),
    );
  }

  cb(null, true);
};

// fileSize and files limits are enforced by multer before the fileFilter runs,
// so an oversized or over-counted upload never touches disk.
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    files: 5, // max 5 files per request
  },
});

module.exports = upload;
