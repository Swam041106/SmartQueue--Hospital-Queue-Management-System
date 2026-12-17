const db = require('./db');
const { HttpError } = require('./mw');
const today = () => new Date().toLocaleDateString('en-CA');
function checkDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) throw HttpError(400, 'Invalid date');
  const max = new Date(Date.now() + 14 * 864e5).toLocaleDateString('en-CA');
  if (d < today() || d > max) throw HttpError(400, 'Date must be within the next 14 days');
}
async function tx(fn) {
  const c = await db.pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
const notify = (c, uid, title, msg) => uid && c.query('INSERT INTO notifications(user_id,title,message) VALUES($1,$2,$3)', [uid, title, msg]);
// Token generation: advisory lock per service makes "max+1" safe under concurrency.
async function issueToken(c, { service_id, date, patient_id = null, walkin_name = null, walkin_phone = null, type = 'online', created_by }) {
  const { rows: [s] } = await c.query('SELECT s.*, h.is_active h_active FROM services s JOIN hospitals h ON h.id=s.hospital_id WHERE s.id=$1', [service_id]);
  if (!s || !s.is_active || !s.h_active) throw HttpError(404, 'Service not available');
  await c.query('SELECT pg_advisory_xact_lock($1)', [s.id]);
  if (patient_id) {
    const d = await c.query(`SELECT 1 FROM appointments WHERE service_id=$1 AND appt_date=$2 AND patient_id=$3 AND status IN ('waiting','called')`, [s.id, date, patient_id]);
    if (d.rowCount) throw HttpError(409, 'You already have an active token for this service and date');
  }
  const { rows: [m] } = await c.query('SELECT COALESCE(MAX(token_number),0) n FROM appointments WHERE service_id=$1 AND appt_date=$2', [s.id, date]);
  if (m.n >= s.daily_token_limit) throw HttpError(409, 'Token limit reached for this day');
  const { rows: [a] } = await c.query(`INSERT INTO appointments(service_id,patient_id,walkin_name,walkin_phone,appt_type,appt_date,token_number,created_by)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [s.id, patient_id, walkin_name, walkin_phone, type, date, m.n + 1, created_by]);
  return a;
}
module.exports = { today, checkDate, tx, notify, issueToken };
