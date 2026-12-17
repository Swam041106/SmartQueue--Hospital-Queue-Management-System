const r = require('express').Router();
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { auth, wrap, HttpError } = require('../mw');
const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });
const check = (req) => { const e = validationResult(req); if (!e.isEmpty()) throw HttpError(400, `Invalid ${e.array()[0].path}`); };
const email = body('email').isEmail().toLowerCase();

r.post('/register', [body('name').trim().notEmpty(), email, body('password').isLength({ min: 8 })], wrap(async (req, res) => {
  check(req);
  const { name, email, phone, password } = req.body;
  const { rows: [u] } = await db.query(`INSERT INTO users(name,email,phone,password_hash,role) VALUES($1,$2,$3,$4,'patient') RETURNING *`,
    [name, email, phone || null, await bcrypt.hash(password, 10)]);
  res.status(201).json({ token: sign(u), user: pub(u) });
}));
r.post('/login', [email, body('password').notEmpty()], wrap(async (req, res) => {
  check(req);
  const { rows: [u] } = await db.query('SELECT * FROM users WHERE email=$1', [req.body.email]);
  if (!u || !u.is_active || !(await bcrypt.compare(req.body.password, u.password_hash))) throw HttpError(401, 'Wrong email or password');
  res.json({ token: sign(u), user: pub(u) });
}));
r.get('/me', auth(), wrap(async (req, res) => {
  res.json(pub((await db.query('SELECT * FROM users WHERE id=$1', [req.user.id])).rows[0]));
}));
module.exports = r;
