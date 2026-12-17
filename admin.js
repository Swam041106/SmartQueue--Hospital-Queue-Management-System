const r = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth, wrap, HttpError } = require('../mw');
r.use(auth(['admin']));
const cols = { hospitals: ['name', 'city', 'address', 'phone', 'is_active'], services: ['hospital_id', 'name', 'description', 'avg_service_mins', 'daily_token_limit', 'is_active'] };
const lists = { hospitals: 'SELECT * FROM hospitals ORDER BY id DESC', services: 'SELECT s.*, h.name hospital_name FROM services s JOIN hospitals h ON h.id=s.hospital_id ORDER BY s.id DESC' };
for (const t of Object.keys(cols)) { // column names come from a fixed whitelist, never from user input
  r.get(`/${t}`, wrap(async (q, s) => s.json((await db.query(lists[t])).rows)));
  r.post(`/${t}`, wrap(async (q, s) => {
    const f = cols[t].filter((k) => q.body[k] !== undefined && q.body[k] !== '');
    if (!f.length) throw HttpError(400, 'No data');
    s.status(201).json((await db.query(`INSERT INTO ${t}(${f}) VALUES(${f.map((_, i) => '$' + (i + 1))}) RETURNING *`, f.map((k) => q.body[k]))).rows[0]);
  }));
  r.put(`/${t}/:id`, wrap(async (q, s) => {
    const f = cols[t].filter((k) => q.body[k] !== undefined);
    if (!f.length) throw HttpError(400, 'No data');
    const { rows: [x] } = await db.query(`UPDATE ${t} SET ${f.map((k, i) => `${k}=$${i + 1}`)} WHERE id=$${f.length + 1} RETURNING *`, [...f.map((k) => q.body[k]), q.params.id]);
    if (!x) throw HttpError(404, 'Not found'); s.json(x);
  }));
  r.delete(`/${t}/:id`, wrap(async (q, s) => { await db.query(`DELETE FROM ${t} WHERE id=$1`, [q.params.id]); s.json({ message: 'Deleted' }); }));
}
r.get('/users', wrap(async (req, res) => {
  res.json((await db.query(`SELECT id,name,email,phone,role,is_active,created_at FROM users WHERE ($1::text IS NULL OR role::text=$1) ORDER BY id DESC`, [req.query.role || null])).rows);
}));
r.post('/users', wrap(async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  if (!name || !email || !password || password.length < 8 || !['staff', 'admin', 'patient'].includes(role)) throw HttpError(400, 'name, email, role and password (8+ chars) required');
  const { rows: [u] } = await db.query('INSERT INTO users(name,email,phone,password_hash,role) VALUES($1,lower($2),$3,$4,$5) RETURNING id,name,email,role',
    [name, email, phone || null, await bcrypt.hash(password, 10), role]);
  res.status(201).json(u);
}));
r.patch('/users/:id', wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw HttpError(400, 'You cannot change your own role or status');
  const { rows: [u] } = await db.query('UPDATE users SET role=COALESCE($1::user_role,role), is_active=COALESCE($2,is_active) WHERE id=$3 RETURNING id,name,email,role,is_active',
    [req.body.role || null, req.body.is_active ?? null, req.params.id]);
  if (!u) throw HttpError(404, 'User not found'); res.json(u);
}));
r.get('/assignments', wrap(async (req, res) => {
  res.json((await db.query(`SELECT sa.user_id,sa.service_id,u.name staff_name,s.name service_name,h.name hospital_name FROM staff_assignments sa
    JOIN users u ON u.id=sa.user_id JOIN services s ON s.id=sa.service_id JOIN hospitals h ON h.id=s.hospital_id ORDER BY u.name`)).rows);
}));
r.post('/assignments', wrap(async (req, res) => {
  const { rows: [u] } = await db.query('SELECT role FROM users WHERE id=$1', [req.body.user_id]);
  if (!u || u.role !== 'staff') throw HttpError(400, 'User must have the staff role');
  await db.query('INSERT INTO staff_assignments VALUES($1,$2) ON CONFLICT DO NOTHING', [req.body.user_id, req.body.service_id]);
  res.status(201).json({ message: 'Assigned' });
}));
r.delete('/assignments/:u/:s', wrap(async (req, res) => {
  await db.query('DELETE FROM staff_assignments WHERE user_id=$1 AND service_id=$2', [req.params.u, req.params.s]); res.json({ message: 'Removed' });
}));
r.get('/reports', wrap(async (req, res) => {
  const t = new Date().toLocaleDateString('en-CA'), from = req.query.from || t, to = req.query.to || t;
  const { rows } = await db.query(`SELECT h.name hospital, s.name service, COUNT(*)::int total,
    COUNT(*) FILTER (WHERE a.status='served')::int served, COUNT(*) FILTER (WHERE a.status='skipped')::int skipped,
    COUNT(*) FILTER (WHERE a.status='absent')::int absent, COUNT(*) FILTER (WHERE a.status='cancelled')::int cancelled,
    COUNT(*) FILTER (WHERE a.appt_type='walkin')::int walkins,
    ROUND(AVG(EXTRACT(EPOCH FROM (a.called_at-a.created_at))/60) FILTER (WHERE a.called_at IS NOT NULL AND a.appt_type='walkin')::numeric,1) avg_walkin_wait_mins,
    ROUND(AVG(EXTRACT(EPOCH FROM (a.completed_at-a.called_at))/60) FILTER (WHERE a.status='served')::numeric,1) avg_service_mins
    FROM appointments a JOIN services s ON s.id=a.service_id JOIN hospitals h ON h.id=s.hospital_id
    WHERE a.appt_date BETWEEN $1 AND $2 GROUP BY h.id,s.id ORDER BY h.name,s.name`, [from, to]);
  const { rows: [c] } = await db.query(`SELECT (SELECT COUNT(*) FROM users WHERE role='patient')::int patients,(SELECT COUNT(*) FROM users WHERE role='staff')::int staff,
    (SELECT COUNT(*) FROM hospitals)::int hospitals,(SELECT COUNT(*) FROM services)::int services`);
  res.json({ from, to, totals: c, rows });
}));
module.exports = r;
