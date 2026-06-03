/**
 * FEMS - Verifies PostgreSQL connectivity via DATABASE_URL in .env.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Pool } = require('pg');

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error('ERROR: DATABASE_URL is missing in .env');
  process.exit(1);
}

// Show URL with password hidden
const masked = dbUrl.replace(/:([^:@/]+)@/, ':****@');
console.log('Using:', masked);

const pool = new Pool({ connectionString: dbUrl });

pool
  .query('SELECT current_user, current_database()')
  .then((res) => {
    console.log('SUCCESS — connected as:', res.rows[0].current_user);
    console.log('Database:', res.rows[0].current_database);
    pool.end();
  })
  .catch((err) => {
    console.error('\nFAILED:', err.message);
    if (err.code === '3D000') {
      console.error(`
Database does not exist yet. Your login works — run: npm run db:init
`);
    } else if (err.code === '28P01') {
      console.error(`
This means the username or password in DATABASE_URL is wrong.

Fix:
  1. Open .env (NOT .env.example) in the project root
  2. Set DATABASE_URL=postgresql://postgres:YOUR_REAL_PASSWORD@localhost:5432/fems_db
  3. Use the same password that works in pgAdmin when you connect to the server

If your password has special characters (@ # % & : / ?), URL-encode them:
  @ → %40   # → %23   % → %25   & → %26

Or reset postgres password in pgAdmin and use a simple password (letters + numbers only).
`);
    }
    pool.end();
    process.exit(1);
  });
