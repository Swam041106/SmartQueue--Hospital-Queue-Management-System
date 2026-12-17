require('dotenv').config();
const express = require('express'), cors = require('cors'), helmet = require('helmet'), morgan = require('morgan');
const db = require('./db');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) { console.error('JWT_SECRET must be set (32+ chars) in .env'); process.exit(1); }
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use(morgan('dev'));
app.get('/api/v1/health', async (req, res, next) => { try { res.json({ status: 'ok', dbTime: (await db.query('SELECT NOW() t')).rows[0].t }); } catch (e) { next(e); } });
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/staff', require('./routes/staff'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use('/api/v1', require('./routes/patient'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => { // every error -> { message }
  const pg = { 23505: [409, 'Already exists'], 23503: [409, 'Record is in use; deactivate it instead'], '22P02': [400, 'Invalid input'], 23514: [400, 'Value not allowed'] }[err.code];
  if (!err.status && !pg) console.error(err);
  res.status(err.status || (pg && pg[0]) || 500).json({ message: err.status ? err.message : pg ? pg[1] : 'Server error' });
});
app.listen(process.env.PORT || 5000, () => console.log('API on port ' + (process.env.PORT || 5000)));
