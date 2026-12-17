require('dotenv').config();
const bcrypt = require('bcryptjs'), { Pool } = require('pg');
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await pool.query(`INSERT INTO users(name,email,password_hash,role) VALUES($1,lower($2),$3,'admin')
      ON CONFLICT (email) DO UPDATE SET role='admin', password_hash=$3, is_active=true`, [ADMIN_NAME || 'Admin', ADMIN_EMAIL, hash]);
    console.log('Admin ready:', ADMIN_EMAIL);
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await pool.end(); }
})();
