require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../db/pool");

(async () => {
  const orgId = 1; // your org
  const name = "Gannon";
  const email = "rowlangannon@gmail.com";
  const password = "G_rizzy3430@";

  const hash = await bcrypt.hash(password, 12);

  await pool.query(
    `INSERT INTO users (organization_id, name, email, password_hash, role)
     VALUES (?, ?, ?, ?, 'ADMIN')`,
    [orgId, name, email, hash]
  );

  console.log("Admin created:", email, password);
  process.exit(0);
})();
