function safeReturnTo(raw) {
  if (!raw) return "/tickets";
  const v = String(raw);

  // Only allow in-app paths (prevents open redirects)
  if (!v.startsWith("/")) return "/tickets";
  if (v.startsWith("//")) return "/tickets";

  // Avoid redirect loops back into auth endpoints
  if (v.startsWith("/login") || v.startsWith("/logout")) return "/tickets";

  return v;
}

function requireAuth(req, res, next) {
  if (req.session?.user) return next();
  const returnTo = safeReturnTo(req.originalUrl);
  return res.redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session?.user) {
      const returnTo = safeReturnTo(req.originalUrl);
      return res.redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
    }
    if (!roles.includes(req.session.user.role)) return res.status(403).send("Forbidden");
    next();
  };
}

module.exports = { requireAuth, requireRole };
