// db/pool.js
const mysql = require("mysql2/promise");
require("dotenv").config();

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

const DB_HOST = requireEnv("DB_HOST");
const DB_USER = requireEnv("DB_USER");
const DB_PASSWORD = process.env.DB_PASSWORD || ""; // allow blank locally
const DB_NAME = requireEnv("DB_NAME");
const DB_PORT = Number(process.env.DB_PORT || 3306);

// SSL options (useful for managed DBs)
const DB_SSL = String(process.env.DB_SSL || "false").toLowerCase() === "true";
const DB_SSL_REJECT = String(process.env.DB_SSL_REJECT_UNAUTHORIZED ?? "true").toLowerCase() === "true";

const pool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  port: DB_PORT,

  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
  queueLimit: 0,

  namedPlaceholders: true,
  decimalNumbers: true,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,

  timezone: "Z",

  ssl: DB_SSL ? { rejectUnauthorized: DB_SSL_REJECT } : undefined
});

module.exports = pool;

