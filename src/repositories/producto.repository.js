const { randomUUID } = require('crypto');
const { pool } = require('../config/db');
const Producto = require('../models/producto.model');

const columnas = 'id, nombre, precio, categoria, stock, descripcion, imagen, precio_anterior';

const columnasEditables = {
  nombre: 'nombre',
  precio: 'precio',
  categoria: 'categoria',
  stock: 'stock',
  descripcion: 'descripcion',
  imagen: 'imagen',
  precioAnterior: 'precio_anterior'
};

async function listar() {
  const { rows } = await pool.query(`SELECT ${columnas} FROM productos ORDER BY id`);
  return rows.map(Producto.desdeFila);
}

async function buscarPorId(id) {
  const { rows } = await pool.query(`SELECT ${columnas} FROM productos WHERE id = $1`, [id]);
  return rows[0] ? Producto.desdeFila(rows[0]) : null;
}

async function transaccion(operacion) {
  const cliente = await pool.connect();
  let errorConexion;
  try {
    await cliente.query('BEGIN');
    const resultado = await operacion(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    try { await cliente.query('ROLLBACK'); } catch (fallo) { errorConexion = fallo; }
    throw error;
  } finally {
    cliente.release(errorConexion);
  }
}

function rutaImagen(version) {
  return `/api/productos/imagenes/${version}`;
}

async function guardarImagen(cliente, productoId, version, archivo) {
  await cliente.query('DELETE FROM producto_imagenes WHERE producto_id = $1', [productoId]);
  if (archivo) {
    await cliente.query(
      'INSERT INTO producto_imagenes (id, producto_id, mime, contenido) VALUES ($1, $2, $3, $4)',
      [version, productoId, archivo.mime, archivo.contenido]
    );
  }
}

async function buscarImagen(version) {
  const { rows } = await pool.query('SELECT mime, contenido FROM producto_imagenes WHERE id = $1', [version]);
  return rows[0] ?? null;
}

async function crear({ nombre, precio, categoria, stock, descripcion, imagen, precioAnterior }, archivo = null) {
  const version = archivo ? randomUUID() : null;
  return transaccion(async (cliente) => {
    const { rows } = await cliente.query(
      `INSERT INTO productos (nombre, precio, categoria, stock, descripcion, imagen, precio_anterior)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${columnas}`,
      [nombre, precio, categoria, stock, descripcion, archivo ? rutaImagen(version) : imagen, precioAnterior ?? null]
    );
    if (archivo) await guardarImagen(cliente, rows[0].id, version, archivo);
    return Producto.desdeFila(rows[0]);
  });
}

async function actualizar(id, cambios, archivo = null) {
  const version = archivo ? randomUUID() : null;
  const datos = archivo ? { ...cambios, imagen: rutaImagen(version) } : cambios;
  const campos = Object.keys(datos).filter((campo) => Object.hasOwn(columnasEditables, campo));
  if (campos.length === 0) return buscarPorId(id);
  const asignaciones = campos.map((campo, i) => `${columnasEditables[campo]} = $${i + 1}`);
  const valores = campos.map((campo) => datos[campo]);
  return transaccion(async (cliente) => {
    const { rows } = await cliente.query(
      `UPDATE productos SET ${asignaciones.join(', ')} WHERE id = $${campos.length + 1} RETURNING ${columnas}`,
      [...valores, id]
    );
    if (!rows[0]) return null;
    if (Object.hasOwn(datos, 'imagen')) await guardarImagen(cliente, id, version, archivo);
    return Producto.desdeFila(rows[0]);
  });
}

async function eliminar(id) {
  const { rowCount } = await pool.query('DELETE FROM productos WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { listar, buscarPorId, crear, actualizar, eliminar, buscarImagen };