const express = require("express");
const router = express.Router();
const auth = require("../controllers/auth.controller");

router.get("/login", auth.getLogin);
router.post("/login", auth.postLogin);
router.post("/logout", auth.postLogout);

module.exports = router;
