const { pool } = require('../config/db');
const Usuario = require('../models/usuario.model');

const columnas = 'id, nombre, email, password_hash, rol';

const columnasEditables = {
  nombre: 'nombre',
  email: 'email',
  passwordHash: 'password_hash',
  rol: 'rol'
};

async function listar() {
  const { rows } = await pool.query(`SELECT ${columnas} FROM usuarios ORDER BY id`);
  return rows.map(Usuario.desdeFila);
}

async function buscarPorId(id) {
  const { rows } = await pool.query(`SELECT ${columnas} FROM usuarios WHERE id = $1`, [id]);
  return rows[0] ? Usuario.desdeFila(rows[0]) : null;
}

async function buscarPorEmail(email) {
  const buscado = String(email ?? '').trim().toLowerCase();
  const { rows } = await pool.query(
    `SELECT ${columnas} FROM usuarios WHERE LOWER(email) = $1`,
    [buscado]
  );
  return rows[0] ? Usuario.desdeFila(rows[0]) : null;
}

async function conTransaccion(operacion) {
  const cliente = await pool.connect();
  let descartar = false;
  try {
    await cliente.query('BEGIN');
    await cliente.query('LOCK TABLE usuarios IN SHARE ROW EXCLUSIVE MODE');
    const resultado = await operacion(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    try { await cliente.query('ROLLBACK'); } catch { descartar = true; }
    throw error;
  } finally {
    cliente.release(descartar);
  }
}

function errorRol(mensaje) {
  const error = new Error(mensaje);
  error.codigoRol = 'ROL_INVALIDO';
  return error;
}

async function verificarActor(cliente, actorId) {
  if (actorId == null) return;
  const { rows } = await cliente.query('SELECT rol FROM usuarios WHERE id = $1', [actorId]);
  if (rows[0]?.rol !== 'admin') throw errorRol('El usuario ya no tiene permisos de administrador.');
}

async function crear({ nombre, email, passwordHash, rol = 'cliente' }, actorId) {
  const insertar = async (cliente) => {
    await verificarActor(cliente, actorId);
    const { rows } = await cliente.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1, $2, $3, $4) RETURNING ${columnas}`,
      [nombre, email, passwordHash, rol]
    );
    return Usuario.desdeFila(rows[0]);
  };
  return actorId == null ? insertar(pool) : conTransaccion(insertar);
}

async function verificarCambio(cliente, actual, actorId) {
  if (Number(actorId) === actual.id) throw errorRol('No puedes modificar tu propio rol ni eliminar tu propia cuenta.');
  if (actual.rol === 'admin') {
    const { rows } = await cliente.query("SELECT COUNT(*)::int AS total FROM usuarios WHERE rol = 'admin'");
    if (rows[0].total <= 1) throw errorRol('Debe permanecer al menos un administrador.');
  }
}

async function actualizar(id, cambios, actorId, validar = () => {}) {
  return conTransaccion(async (cliente) => {
    await verificarActor(cliente, actorId);
    const { rows } = await cliente.query(`SELECT ${columnas} FROM usuarios WHERE id = $1`, [id]);
    if (!rows[0]) return null;
    const actual = Usuario.desdeFila(rows[0]);
    validar(actual);
    if (cambios.rol !== undefined && cambios.rol !== actual.rol) await verificarCambio(cliente, actual, actorId);
    const campos = Object.keys(cambios).filter((campo) => Object.hasOwn(columnasEditables, campo));
    if (!campos.length) return actual;
    const asignaciones = campos.map((campo, i) => `${columnasEditables[campo]} = $${i + 1}`);
    const valores = campos.map((campo) => cambios[campo]);
    const resultado = await cliente.query(`UPDATE usuarios SET ${asignaciones.join(', ')} WHERE id = $${campos.length + 1} RETURNING ${columnas}`, [...valores, id]);
    return Usuario.desdeFila(resultado.rows[0]);
  });
}

async function eliminar(id, actorId) {
  return conTransaccion(async (cliente) => {
    await verificarActor(cliente, actorId);
    const { rows } = await cliente.query(`SELECT ${columnas} FROM usuarios WHERE id = $1`, [id]);
    if (!rows[0]) return false;
    await verificarCambio(cliente, Usuario.desdeFila(rows[0]), actorId);
    const resultado = await cliente.query('DELETE FROM usuarios WHERE id = $1', [id]);
    return resultado.rowCount > 0;
  });
}

module.exports = { listar, buscarPorId, buscarPorEmail, crear, actualizar, eliminar };