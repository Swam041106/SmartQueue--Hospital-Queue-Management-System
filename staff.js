const r = require('express').Router();
const db = require('../db');
const { auth, wrap, HttpError } = require('../mw');
const { today, tx, notify, issueToken } = require('../queue');
r.use(auth(['staff', 'admin']));
const canManage = async (u, sid) => {
  if (u.role === 'admin') return;
  if (!(await db.query('SELECT 1 FROM staff_assignments WHERE user_id=$1 AND service_id=$2', [u.id, sid])).rowCount) throw HttpError(403, 'Not assigned to this service');
};
r.get('/services', wrap(async (req, res) => {
  const { rows } = await db.query(`SELECT s.id,s.name,h.name hospital_name FROM services s JOIN hospitals h ON h.id=s.hospital_id
    WHERE s.is_active AND ($1='admin' OR s.id IN (SELECT service_id FROM staff_assignments WHERE user_id=$2)) ORDER BY h.name,s.name`, [req.user.role, req.user.id]);
  res.json(rows);
}));
r.get('/queue/:sid', wrap(async (req, res) => {
  const sid = Number(req.params.sid); await canManage(req.user, sid);
  const active = (await db.query(`SELECT a.id,a.token_number,a.status,a.appt_type,COALESCE(u.name,a.walkin_name) patient_name,COALESCE(u.phone,a.walkin_phone) phone
    FROM appointments a LEFT JOIN users u ON u.id=a.patient_id WHERE a.service_id=$1 AND a.appt_date=$2 AND a.status IN ('waiting','called') ORDER BY a.token_number`, [sid, today()])).rows;
  const counts = (await db.query(`SELECT status, COUNT(*)::int n FROM appointments WHERE service_id=$1 AND appt_date=$2 GROUP BY status`, [sid, today()])).rows;
  res.json({ active, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) });
}));
r.post('/call-next', wrap(async (req, res) => {
  const sid = Number(req.body.service_id); await canManage(req.user, sid);
  const a = await tx(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock($1)', [sid]);
    const d = today();
    if ((await c.query(`SELECT 1 FROM appointments WHERE service_id=$1 AND appt_date=$2 AND status='called'`, [sid, d])).rowCount) throw HttpError(409, 'Finish the current patient first');
    const { rows: [n] } = await c.query(`UPDATE appointments SET status='called', called_at=NOW() WHERE id=(SELECT id FROM appointments
      WHERE service_id=$1 AND appt_date=$2 AND status='waiting' ORDER BY token_number LIMIT 1) RETURNING *`, [sid, d]);
    if (!n) throw HttpError(404, 'No patients waiting');
    const { rows: [third] } = await c.query(`SELECT patient_id FROM appointments WHERE service_id=$1 AND appt_date=$2 AND status='waiting' AND patient_id IS NOT NULL ORDER BY token_number OFFSET 2 LIMIT 1`, [sid, d]);
    await notify(c, n.patient_id, 'It is your turn', `Token #${n.token_number} is being called. Please go to the counter.`);
    await notify(c, third && third.patient_id, 'Almost your turn', 'Only 2 patients are ahead of you. Please be ready.');
    return n;
  });
  res.json(a);
}));
r.post('/appointments/:id/status', wrap(async (req, res) => {
  const st = req.body.status;
  if (!['served', 'skipped', 'absent'].includes(st)) throw HttpError(400, 'Status must be served, skipped or absent');
  const { rows: [a] } = await db.query('SELECT * FROM appointments WHERE id=$1', [req.params.id]);
  if (!a) throw HttpError(404, 'Appointment not found');
  await canManage(req.user, a.service_id);
  if (!['waiting', 'called'].includes(a.status)) throw HttpError(409, `Already ${a.status}`);
  if (st === 'served' && a.status !== 'called') throw HttpError(409, 'Call the patient before marking served');
  const { rows: [u] } = await db.query('UPDATE appointments SET status=$1, completed_at=NOW() WHERE id=$2 RETURNING *', [st, a.id]);
  if (a.patient_id) await db.query('INSERT INTO notifications(user_id,title,message) VALUES($1,$2,$3)', [a.patient_id, `Token ${st}`, `Your token #${a.token_number} was marked ${st}.`]);
  res.json(u);
}));
r.post('/walkin', wrap(async (req, res) => {
  const sid = Number(req.body.service_id); await canManage(req.user, sid);
  if (!req.body.name || !req.body.name.trim()) throw HttpError(400, 'Patient name required');
  res.status(201).json(await tx((c) => issueToken(c, { service_id: sid, date: today(), walkin_name: req.body.name.trim(), walkin_phone: req.body.phone || null, type: 'walkin', created_by: req.user.id })));
}));
module.exports = r;
