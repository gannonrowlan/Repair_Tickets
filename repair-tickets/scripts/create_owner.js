require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../db/pool");

function requireEnv(name) {
  const value = String(process.env[name] || "").trim();
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function normalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

(async () => {
  try {
    const envOrgId = process.env.ORG_ID ? Number(process.env.ORG_ID) : null;
    const organization_id = Number.isInteger(envOrgId) && envOrgId > 0 ? envOrgId : null;

    const name = requireEnv("OWNER_NAME");
    const email = normalizeEmail(requireEnv("OWNER_EMAIL"));
    const password = requireEnv("OWNER_PASSWORD");

    if (password.length < 12) {
      throw new Error("OWNER_PASSWORD must be at least 12 characters");
    }

    let orgIdFinal = organization_id;
    if (!orgIdFinal) {
      const [[row]] = await pool.query(
        `SELECT COALESCE(MAX(organization_id), 0) AS maxOrg FROM users`
      );
      orgIdFinal = Number(row.maxOrg) + 1;
    }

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
      [orgIdFinal, name, email, password_hash]
    );

    console.log("✅ OWNER created.");
    console.log("Org ID (enter this at login):", orgIdFinal);
    console.log("Email:", email);
    console.log("User will be forced to change password on first login.");
    process.exit(0);
  } catch (e) {
    console.error(e.message || e);
    process.exit(1);
  }
})();
