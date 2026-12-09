const { Pool } = require('pg');
require('dotenv').config();

// Hosted Postgres (Neon) only accepts encrypted connections. SSL is on when DB_SSL=1
// or when the host is a Neon host; a local database without SSL still works.
const useSsl = process.env.DB_SSL === '1' || /\.neon\.tech$/.test(process.env.DB_HOST || '');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  // The database suspends when idle and drops open connections, so don't keep idle ones long.
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
  // Serverless functions each hold their own pool: keep it small (Neon's pooler handles the rest).
  max: process.env.VERCEL ? 3 : 10,
});

// A dropped idle connection must not crash the server; the pool opens a new one on the next query.
pool.on('error', (err) => {
  console.error('Idle database connection closed:', err.message);
});

module.exports = pool;
