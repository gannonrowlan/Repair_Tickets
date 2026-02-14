function attachTenant(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.orgId = req.session.user?.organization_id || null;
  next();
}
module.exports = { attachTenant };