const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const tickets = require("../controllers/tickets.controller");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const csrf = require("csurf");

const csrfProtection = csrf();

// ---- Upload hardening ----
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const maxMb = Number(process.env.UPLOAD_MAX_MB || 20);
const MAX_BYTES = Math.max(1, maxMb) * 1024 * 1024;

// Adjust these to your needs
const ALLOWED_EXT = new Set([
  ".pdf",
  ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".txt", ".csv",
  ".doc", ".docx",
  ".xls", ".xlsx",
  ".ppt", ".pptx",
]);

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = String(file.mimetype || "").toLowerCase();

  // Block unknown extensions
  if (!ALLOWED_EXT.has(ext)) return cb(new Error("INVALID_FILE_TYPE"));

  // Some clients send empty/unknown mimetype. Prefer MIME when present; allow images by ext fallback.
  if (mime && !ALLOWED_MIME.has(mime)) {
    const imageExt = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);
    if (!(mime.startsWith("image/") && imageExt.has(ext))) return cb(new Error("INVALID_FILE_TYPE"));
  }

  return cb(null, true);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter,
});

function attachmentUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    // Defensive cleanup if anything got written
    try {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
    } catch (_) {}

    let code = "upload_failed";
    if (err.code === "LIMIT_FILE_SIZE") code = "file_too_large";
    if (err.message === "INVALID_FILE_TYPE") code = "invalid_type";

    return res.redirect(`/tickets/${req.params.id}?uploadError=${code}`);
  });
}

// ---- Standard routes ----
router.get("/", requireAuth, tickets.list);
router.get("/new", requireAuth, tickets.getNew);

router.post("/", requireAuth, tickets.postNew);
router.post("/bulk-delete", requireAuth, requireRole("OWNER"), tickets.bulkDeleteTickets);
router.get("/:id", requireAuth, tickets.detail);
router.post("/:id/update", requireAuth, tickets.updateMeta);
router.post("/:id/delete", requireAuth, requireRole("OWNER"), tickets.deleteTicket);

router.post("/:id/notes", requireAuth, tickets.addNote);
router.post("/:id/parts", requireAuth, tickets.addPart);
router.post("/:id/archive-done", requireAuth, tickets.archiveDone);
router.post("/:id/unarchive-done", requireAuth, tickets.unarchiveDone);

router.post(
  "/:id/attachments",
  requireAuth,
  attachmentUpload,
  csrfProtection,
  tickets.addAttachment
);

router.get(
  "/:ticketId/attachments/:attachmentId/download",
  requireAuth,
  tickets.downloadAttachment
);

module.exports = router;
