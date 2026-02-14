require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const csrf = require("csurf");
const methodOverride = require("method-override");

const { attachTenant } = require("./middleware/tenant");

const authRoutes = require("./routes/auth.routes");
const ticketRoutes = require("./routes/tickets.routes");
const adminRoutes = require("./routes/admin.routes");
const accountRoutes = require("./routes/account.routes");

const MySQLStore = require("express-mysql-session")(session);
const { pool } = require("./db/pool");

const app = express();

if (!process.env.SESSION_SECRET) {
  throw new Error("Missing required env var: SESSION_SECRET");
}

if (process.env.NODE_ENV === "production") {
  // Required when the app is behind a proxy/ingress so secure cookies work.
  app.set("trust proxy", 1);
}

// Basic app config
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

/**
 * Helmet (security headers)
 * - Keep COEP disabled since many apps don't need it and it can break embedding resources.
 * - Use a CSP HEADER here (this is the real way). Your meta CSP can remain as fallback.
 */
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: "no-referrer" },
  })
);

// CSP via headers (recommended)
app.use(
  helmet.contentSecurityPolicy({
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", "data:"],
      scriptSrc: ["'self'"],
      // IMPORTANT: allows inline style="" attributes in your EJS (your templates use these)
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  })
);

// Body parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(methodOverride("_method"));

// Static
app.use("/public", express.static(path.join(__dirname, "public")));
// app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // MVP only (local files)

// Sessions (MySQL store)
const sessionStore = new MySQLStore({}, pool);

app.use(
  session({
    key: "repair.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: Number(process.env.SESSION_MAX_AGE_MS || 1000 * 60 * 60 * 24 * 7),
    },
  })
);

// Tenant + auth locals
app.use(attachTenant);

// CSRF (global) — skip multipart attachment uploads so Multer can parse fields first
const csrfProtection = csrf();

app.use((req, res, next) => {
  const isAttachmentUpload =
    req.method === "POST" && /^\/tickets\/\d+\/attachments$/.test(req.path);

  if (isAttachmentUpload) return next(); // handled by route-level csrf after multer
  return csrfProtection(req, res, next);
});

app.use((req, res, next) => {
  try {
    res.locals.csrfToken =
      typeof req.csrfToken === "function" ? req.csrfToken() : "";
    return next();
  } catch (err) {
    return next(err);
  }
});

// Routes
app.get("/", (req, res) => {
  return res.redirect("/tickets");
});

// Chrome DevTools may probe this endpoint automatically on localhost.
// Respond with 204 so it does not fall through to Express's 404 handler,
// which sends a strict fallback CSP and triggers noisy browser console warnings.
app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => {
  return res.status(204).end();
});

app.use(authRoutes);
app.use("/account", accountRoutes);
app.use("/tickets", ticketRoutes);
app.use("/admin", adminRoutes);

app.get("/health", (req, res) => res.status(200).send("ok"));

// CSRF error handler (MUST be before generic error handler)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.code === "EBADCSRFTOKEN") {
    // If this was a multipart upload (multer ran before csurf), delete the orphaned file.
    // This prevents your uploads folder from filling up with files from failed/expired forms.
    try {
      if (req.file && req.file.path) {
        const uploadDir = path.resolve(process.env.UPLOAD_DIR || "uploads") + path.sep;
        const filePath = path.resolve(req.file.path);
        if (filePath.startsWith(uploadDir)) {
          fs.unlink(filePath, () => {});
        }
      }
    } catch (_) {}

    return res.status(403).send("Form expired. Refresh the page and try again.");
  }
  next(err);
});

// Generic error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err);
  res
  return res
    .status(500)
    .send(process.env.NODE_ENV === "production" ? "Server error" : err.stack);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running on http://localhost:${port}`));
