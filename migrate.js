require('dotenv').config();
const fs = require('fs'), path = require('path'), { Pool } = require('pg');
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    if (process.argv.includes('--reset')) await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await pool.query(fs.readFileSync(path.join(__dirname, '../sql/schema.sql'), 'utf8'));
    console.log('Schema created');
  } catch (e) { console.error('Migration failed:', e.message, '\n(use "npm run migrate:reset" to wipe and recreate)'); process.exitCode = 1; }
  finally { await pool.end(); }
})();
