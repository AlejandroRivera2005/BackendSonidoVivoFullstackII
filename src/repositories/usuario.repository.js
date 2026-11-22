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

async function crear({ nombre, email, passwordHash, rol = 'cliente' }) {
  const { rows } = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol)
     VALUES ($1, $2, $3, $4)
     RETURNING ${columnas}`,
    [nombre, email, passwordHash, rol]
  );
  return Usuario.desdeFila(rows[0]);
}

async function ejecutarCambioProtegido(id, actorId, operacion) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query('LOCK TABLE usuarios IN SHARE ROW EXCLUSIVE MODE');
    const { rows } = await cliente.query(`SELECT ${columnas} FROM usuarios WHERE id = $1`, [id]);
    if (!rows[0]) return { encontrado: false, resultado: null };
    const actual = Usuario.desdeFila(rows[0]);
    if (Number(actorId) === Number(id)) {
      const error = new Error('No puedes modificar tu propio rol ni eliminar tu propia cuenta.');
      error.codigoRol = 'PROPIO_ADMIN';
      throw error;
    }
    if (actual.rol === 'admin') {
      const { rows: conteo } = await cliente.query("SELECT COUNT(*)::int AS total FROM usuarios WHERE rol = 'admin'");
      if (conteo[0].total <= 1) {
        const error = new Error('Debe permanecer al menos un administrador.');
        error.codigoRol = 'ULTIMO_ADMIN';
        throw error;
      }
    }
    const resultado = await operacion(cliente);
    await cliente.query('COMMIT');
    return { encontrado: true, resultado };
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}

async function actualizar(id, cambios, actorId) {
  const campos = Object.keys(cambios).filter((campo) => campo in columnasEditables);
  if (campos.length === 0) return buscarPorId(id);
  const asignaciones = campos.map((campo, i) => `${columnasEditables[campo]} = $${i + 1}`);
  const valores = campos.map((campo) => cambios[campo]);
  const consulta = `UPDATE usuarios SET ${asignaciones.join(', ')} WHERE id = $${campos.length + 1} RETURNING ${columnas}`;
  if (cambios.rol !== undefined) {
    const actual = await buscarPorId(id);
    if (!actual) return null;
    if (actual.rol !== cambios.rol) {
      const operacion = await ejecutarCambioProtegido(id, actorId, async (cliente) => {
        const { rows } = await cliente.query(consulta, [...valores, id]);
        return rows[0] ? Usuario.desdeFila(rows[0]) : null;
      });
      return operacion.resultado;
    }
  }
  const { rows } = await pool.query(consulta, [...valores, id]);
  return rows[0] ? Usuario.desdeFila(rows[0]) : null;
}

async function eliminar(id, actorId) {
  const operacion = await ejecutarCambioProtegido(id, actorId, async (cliente) => {
    const { rowCount } = await cliente.query('DELETE FROM usuarios WHERE id = $1', [id]);
    return rowCount > 0;
  });
  return operacion.encontrado && operacion.resultado;
}

async function asignarRol(id, rol) {
  if (!['cliente', 'admin'].includes(rol)) throw new Error('Rol no permitido.');
  const { rows } = await pool.query(
    `UPDATE usuarios SET rol = $1 WHERE id = $2 RETURNING ${columnas}`,
    [rol, id]
  );
  return rows[0] ? Usuario.desdeFila(rows[0]) : null;
}

module.exports = { listar, buscarPorId, buscarPorEmail, crear, actualizar, eliminar, asignarRol };