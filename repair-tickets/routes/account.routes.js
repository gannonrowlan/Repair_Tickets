const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const account = require("../controllers/account.controller");

router.get("/change-password", requireAuth, account.getChangePassword);
router.post("/change-password", requireAuth, account.postChangePassword);

module.exports = router;
