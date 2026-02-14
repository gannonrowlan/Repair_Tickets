const DEFAULT_RETURN_TO = "/tickets";

function safeReturnTo(raw) {
  if (!raw) return DEFAULT_RETURN_TO;
  const value = String(raw).trim();

  // Only allow in-app paths (prevents open redirects)
  if (!value.startsWith("/") || value.startsWith("//")) return DEFAULT_RETURN_TO;

  // Guard against malformed/obfuscated paths
  if (value.includes("\\") || /[\u0000-\u001F\u007F]/.test(value)) return DEFAULT_RETURN_TO;

  // Avoid redirect loops back into auth endpoints
  if (value.startsWith("/login") || value.startsWith("/logout")) return DEFAULT_RETURN_TO;

  return value;
}

function getSessionUser(req) {
  return req.session?.user || null;
}

function redirectToLogin(req, res) {
  const returnTo = safeReturnTo(req.originalUrl);
  return res.redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
}

function requireAuth(req, res, next) {
  if (getSessionUser(req)) return next();
  return redirectToLogin(req, res);
}

function requireRole(...roles) {
  const allowedRoles = new Set(
    roles
      .map((role) => String(role || "").trim().toUpperCase())
      .filter(Boolean)
  );

  if (allowedRoles.size === 0) {
    throw new Error("requireRole requires at least one role");
  }

  return (req, res, next) => {
    const user = getSessionUser(req);
    if (!user) return redirectToLogin(req, res);

    const userRole = String(user.role || "").trim().toUpperCase();
    if (!allowedRoles.has(userRole)) return res.status(403).send("Forbidden");

    return next();
  };
}

module.exports = { requireAuth, requireRole, safeReturnTo };