const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const admin = require("../controllers/admin.controller");

// OWNER can do everything here too
router.get("/users", requireAuth, requireRole("OWNER", "ADMIN", "MANAGER"), admin.listUsers);
router.get("/users/new", requireAuth, requireRole("OWNER", "ADMIN", "MANAGER"), admin.getNewUser);
router.post("/users", requireAuth, requireRole("OWNER", "ADMIN", "MANAGER"), admin.postNewUser);
router.post("/users/:id/toggle", requireAuth, requireRole("OWNER", "ADMIN", "MANAGER"), admin.toggleActive);

module.exports = router;

