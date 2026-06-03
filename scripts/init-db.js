/**
 * FEMS - Creates the database and applies schema/seed SQL.
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('Set DATABASE_URL in .env (see .env.example)');
    process.exit(1);
  }

  const match = dbUrl.match(/\/([^/?]+)(\?|$)/);
  const dbName = match ? match[1] : 'fems_db';
  const adminUrl = dbUrl.replace(`/${dbName}`, '/postgres');

  const adminPool = new Pool({ connectionString: adminUrl });
  const exists = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
    dbName,
  ]);
  if (exists.rows.length === 0) {
    await adminPool.query(`CREATE DATABASE ${dbName}`);
    console.log(`Created database: ${dbName}`);
  } else {
    console.log(`Database already exists: ${dbName}`);
  }
  await adminPool.end();

  const pool = new Pool({ connectionString: dbUrl });
  const schema = fs.readFileSync(
    path.join(__dirname, '../database/schema.sql'),
    'utf8'
  );
  await pool.query(schema);
  console.log('Schema applied.');

  const seedPath = path.join(__dirname, '../database/seed.sql');
  if (fs.existsSync(seedPath)) {
    const seed = fs.readFileSync(seedPath, 'utf8');
    if (seed.trim()) {
      await pool.query(seed);
      console.log('Seed applied.');
    }
  }

  const migrationsDir = path.join(__dirname, '../database/migrations');
  if (fs.existsSync(migrationsDir)) {
    const migrationFiles = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    for (const file of migrationFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await pool.query(sql);
      console.log(`Migration applied: ${file}`);
    }
  }

  await pool.end();
  console.log('Database ready.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
