const { pool } = require('../config/db');

async function crear({ nombre, email, mensaje }) {
  const { rows } = await pool.query('INSERT INTO contactos (nombre, email, mensaje) VALUES ($1, $2, $3) RETURNING id', [nombre, email, mensaje]);
  return rows[0];
}

async function listar() {
  const { rows } = await pool.query('SELECT id, nombre, email, mensaje, creado_en FROM contactos ORDER BY id DESC LIMIT 100');
  return rows;
}

module.exports = { crear, listar };