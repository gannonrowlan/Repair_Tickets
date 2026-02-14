require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../db/pool");

function normalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

(async () => {
  try {
    // If you set ORG_ID in .env, this will use it. Otherwise it will auto-pick next integer.
    const envOrgId = process.env.ORG_ID ? Number(process.env.ORG_ID) : null;
    const organization_id = Number.isInteger(envOrgId) && envOrgId > 0 ? envOrgId : null;

    const name = "Jason Moeller";
    const email = "jason@peaksaudio.com";
    const password = "ChangeMe123!";

    // If org id not provided, pick next available org id (MAX + 1)
    let orgIdFinal = organization_id;
    if (!orgIdFinal) {
      const [[row]] = await pool.query(
        `SELECT COALESCE(MAX(organization_id), 0) AS maxOrg FROM users`
      );
      orgIdFinal = Number(row.maxOrg) + 1;
    }

    // prevent duplicate OWNER in this org
    const [[existingOwner]] = await pool.query(
      `SELECT id FROM users WHERE organization_id = ? AND role = 'OWNER' LIMIT 1`,
      [orgIdFinal]
    );
    if (existingOwner) {
      console.log("An OWNER already exists for this org.");
      console.log("Org ID:", orgIdFinal);
      process.exit(0);
    }

    const password_hash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO users (organization_id, name, email, password_hash, role, is_active, must_change_password, created_at)
       VALUES (?, ?, ?, ?, 'OWNER', 1, 1, NOW())`,
      [orgIdFinal, name, normalizeEmail(email), password_hash]
    );

    console.log("✅ OWNER created.");
    console.log("Org ID (enter this at login):", orgIdFinal);
    console.log("Company label (human): Peaks Audio Productions");
    console.log("Email:", email);
    console.log("Temporary password:", password);
    console.log("User will be forced to change password on first login.");
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
