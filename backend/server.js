require('dotenv').config({ path: '../.env' });
const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Wraps async handlers so a DB error returns 500 instead of crashing the process
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  });

app.get('/health', wrap(async (_req, res) => {
  await pool.query('SELECT 1');           // proves the DB is reachable too
  res.json({ status: 'ok' });
}));

app.get('/api/notes', wrap(async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT id, body, created_at FROM notes ORDER BY created_at DESC');
  res.json(rows);
}));

app.post('/api/notes', wrap(async (req, res) => {
  const body = (req.body.body || '').trim();
  if (!body || body.length > 500) {
    return res.status(400).json({ error: 'body must be 1-500 characters' });
  }
  const { rows } = await pool.query(
    'INSERT INTO notes (body) VALUES ($1) RETURNING id, body, created_at',
    [body]);                               // $1 = parameterised, prevents SQL injection
  res.status(201).json(rows[0]);
}));

app.delete('/api/notes/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid id' });
  await pool.query('DELETE FROM notes WHERE id = $1', [id]);
  res.status(204).end();
}));

const path = require('path');

app.use(express.static(path.join(__dirname, 'public')));
// Any non-API route returns index.html so the React app loads
app.get('*', (_req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'index.html')));


const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API listening on ${port}`));