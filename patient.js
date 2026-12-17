const r = require('express').Router();
const db = require('../db');
const { auth, wrap, HttpError } = require('../mw');
const { today, checkDate, tx, notify, issueToken } = require('../queue');

r.get('/hospitals', wrap(async (req, res) => {
  res.json((await db.query('SELECT * FROM hospitals WHERE is_active AND (name ILIKE $1 OR city ILIKE $1) ORDER BY name', [`%${req.query.q || ''}%`])).rows);
}));
r.get('/services', wrap(async (req, res) => {
  const { rows } = await db.query(`SELECT s.id,s.name,s.description,s.avg_service_mins,h.id hospital_id,h.name hospital_name,h.city,
    (SELECT COUNT(*) FROM appointments a WHERE a.service_id=s.id AND a.appt_date=$3 AND a.status='waiting')::int waiting
    FROM services s JOIN hospitals h ON h.id=s.hospital_id
    WHERE s.is_active AND h.is_active AND ($2::int IS NULL OR h.id=$2) AND (s.name ILIKE $1 OR h.name ILIKE $1 OR h.city ILIKE $1)
    ORDER BY h.name, s.name`, [`%${req.query.q || ''}%`, req.query.hospital_id || null, today()]);
  res.json(rows);
}));
// Public live queue (also used by Android): now serving, people waiting, estimated wait for a new joiner
r.get('/queue/:id', wrap(async (req, res) => {
  const { rows: [q] } = await db.query(`SELECT s.avg_service_mins,
    (SELECT MAX(token_number) FROM appointments WHERE service_id=s.id AND appt_date=$2 AND called_at IS NOT NULL) serving,
    (SELECT COUNT(*) FROM appointments WHERE service_id=s.id AND appt_date=$2 AND status='waiting')::int waiting,
    (SELECT COUNT(*) FROM appointments WHERE service_id=s.id AND appt_date=$2 AND status='called')::int in_progress
    FROM services s WHERE s.id=$1`, [req.params.id, today()]);
  if (!q) throw HttpError(404, 'Service not found');
  res.json({ ...q, estimated_wait_mins: (q.waiting + q.in_progress) * q.avg_service_mins });
}));

r.post('/appointments', auth(['patient']), wrap(async (req, res) => {
  const { service_id, date } = req.body; checkDate(date);
  const a = await tx(async (c) => {
    const a = await issueToken(c, { service_id, date, patient_id: req.user.id, created_by: req.user.id });
    await notify(c, req.user.id, 'Appointment booked', `Your token is #${a.token_number} for ${a.appt_date}.`);
    return a;
  });
  res.status(201).json(a);
}));
r.get('/appointments/mine', auth(['patient']), wrap(async (req, res) => {
  const { rows } = await db.query(`SELECT a.id,a.service_id,a.appt_date,a.token_number,a.status,a.appt_type,s.name service_name,s.avg_service_mins,h.name hospital_name,
    (SELECT COUNT(*) FROM appointments x WHERE x.service_id=a.service_id AND x.appt_date=a.appt_date AND x.token_number<a.token_number AND x.status IN ('waiting','called'))::int ahead,
    (SELECT MAX(token_number) FROM appointments x WHERE x.service_id=a.service_id AND x.appt_date=a.appt_date AND x.called_at IS NOT NULL) serving
    FROM appointments a JOIN services s ON s.id=a.service_id JOIN hospitals h ON h.id=s.hospital_id
    WHERE a.patient_id=$1 ORDER BY a.appt_date DESC, a.token_number DESC LIMIT 50`, [req.user.id]);
  res.json(rows.map((a) => ({ ...a, estimated_wait_mins: a.status === 'waiting' ? a.ahead * a.avg_service_mins : null })));
}));
const own = async (c, id, uid) => {
  const { rows: [a] } = await c.query('SELECT * FROM appointments WHERE id=$1 AND patient_id=$2 FOR UPDATE', [id, uid]);
  if (!a) throw HttpError(404, 'Appointment not found');
  if (a.status !== 'waiting') throw HttpError(409, `Cannot change an appointment that is ${a.status}`);
  return a;
};
r.post('/appointments/:id/cancel', auth(['patient']), wrap(async (req, res) => {
  await tx(async (c) => {
    const a = await own(c, req.params.id, req.user.id);
    await c.query(`UPDATE appointments SET status='cancelled', completed_at=NOW() WHERE id=$1`, [a.id]);
    await notify(c, req.user.id, 'Appointment cancelled', `Token #${a.token_number} on ${a.appt_date} was cancelled.`);
  });
  res.json({ message: 'Cancelled' });
}));
r.post('/appointments/:id/reschedule', auth(['patient']), wrap(async (req, res) => {
  checkDate(req.body.date);
  const n = await tx(async (c) => {
    const a = await own(c, req.params.id, req.user.id);
    await c.query(`UPDATE appointments SET status='cancelled', completed_at=NOW() WHERE id=$1`, [a.id]);
    const n = await issueToken(c, { service_id: a.service_id, date: req.body.date, patient_id: req.user.id, created_by: req.user.id });
    await notify(c, req.user.id, 'Appointment rescheduled', `New token #${n.token_number} on ${n.appt_date}.`);
    return n;
  });
  res.json(n);
}));
r.get('/notifications', auth(), wrap(async (req, res) => {
  res.json((await db.query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [req.user.id])).rows);
}));
r.post('/notifications/read-all', auth(), wrap(async (req, res) => {
  await db.query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]); res.json({ message: 'ok' });
}));
module.exports = r;
