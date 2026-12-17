const jwt = require('jsonwebtoken');
const db = require('./db');
const HttpError = (status, message) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// auth(['admin']) = only admins; auth() = any logged-in user. Role is re-read from DB each request.
const auth = (roles = []) => wrap(async (req, res, next) => {
  let p;
  try { p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET); }
  catch { throw HttpError(401, 'Please log in'); }
  const { rows: [u] } = await db.query('SELECT id, role, is_active FROM users WHERE id=$1', [p.id]);
  if (!u || !u.is_active) throw HttpError(401, 'Account disabled or missing');
  if (roles.length && !roles.includes(u.role)) throw HttpError(403, 'Forbidden');
  req.user = { id: u.id, role: u.role };
  next();
});
module.exports = { auth, wrap, HttpError };
