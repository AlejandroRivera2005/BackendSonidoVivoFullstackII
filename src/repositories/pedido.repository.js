const { pool } = require('../config/db');
const { createHash } = require('node:crypto');
const Pedido = require('../models/pedido.model');
const ErrorApp = require('../utils/errores');

const columnas = `p.id, p.usuario_id, p.nombre, p.total, p.cantidad, p.entrega, p.direccion,
  COALESCE((SELECT json_agg(json_build_object(
    'productoId', d.producto_id,
    'nombre', d.nombre_producto,
    'precioUnitario', d.precio_unitario,
    'cantidad', d.cantidad,
    'subtotal', d.subtotal
  ) ORDER BY d.id) FROM pedido_detalles d WHERE d.pedido_id = p.id), '[]'::json) AS items`;

async function listar() {
  const { rows } = await pool.query(`SELECT ${columnas} FROM pedidos p ORDER BY p.id`);
  return rows.map(Pedido.desdeFila);
}

async function listarPorUsuario(usuarioId) {
  const { rows } = await pool.query(
    `SELECT ${columnas} FROM pedidos p WHERE p.usuario_id = $1 ORDER BY p.id`,
    [usuarioId]
  );
  return rows.map(Pedido.desdeFila);
}

async function buscarPorId(id, conexion = pool) {
  const { rows } = await conexion.query(`SELECT ${columnas} FROM pedidos p WHERE p.id = $1`, [id]);
  return rows[0] ? Pedido.desdeFila(rows[0]) : null;
}

async function buscarPorIdDeUsuario(id, usuarioId) {
  const { rows } = await pool.query(
    `SELECT ${columnas} FROM pedidos p WHERE p.id = $1 AND p.usuario_id = $2`,
    [id, usuarioId]
  );
  return rows[0] ? Pedido.desdeFila(rows[0]) : null;
}

async function crear({ usuarioId, items, entrega, direccion }, clave) {
  const cliente = await pool.connect();
  let descartar = false;
  try {
    await cliente.query('BEGIN');

    const cantidades = new Map();
    for (const item of items) {
      const acumulado = (cantidades.get(item.productoId) || 0) + item.cantidad;
      if (!Number.isSafeInteger(acumulado) || acumulado > 2147483647) {
        throw new ErrorApp(400, 'Cantidad fuera de rango.');
      }
      cantidades.set(item.productoId, acumulado);
    }

    if (clave) {
      const huella = createHash('sha256').update(JSON.stringify([entrega, direccion ?? null, [...cantidades].sort((a, b) => a[0] - b[0])])).digest('hex');
      const reserva = await cliente.query('INSERT INTO pedido_operaciones (usuario_id, clave, huella) VALUES ($1, $2, $3) ON CONFLICT (usuario_id, clave) DO NOTHING RETURNING clave', [usuarioId, clave, huella]);
      if (!reserva.rowCount) {
        const { rows } = await cliente.query('SELECT huella, resultado FROM pedido_operaciones WHERE usuario_id = $1 AND clave = $2', [usuarioId, clave]);
        if (!rows[0] || rows[0].huella !== huella) throw new ErrorApp(409, 'La clave de operación corresponde a otro pedido.');
        if (!rows[0].resultado) throw new ErrorApp(409, 'El pedido todavía no está disponible.');
        await cliente.query('COMMIT');
        return new Pedido(rows[0].resultado);
      }
    }

    const detalles = [];
    let total = 0;
    let cantidad = 0;

    for (const productoId of [...cantidades.keys()].sort((a, b) => a - b)) {
      const unidades = cantidades.get(productoId);
      const { rows } = await cliente.query(
        'SELECT id, nombre, precio, stock FROM productos WHERE id = $1 FOR UPDATE',
        [productoId]
      );
      const producto = rows[0];
      if (!producto) throw new ErrorApp(404, `Producto ${productoId} no encontrado.`);
      if (producto.stock < unidades) {
        throw new ErrorApp(409, `Stock insuficiente para ${producto.nombre}.`);
      }

      const precio = Number(producto.precio);
      const subtotal = precio * unidades;
      if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(total + subtotal)) {
        throw new ErrorApp(400, 'El total excede el rango permitido.');
      }
      if (cantidad + unidades > 2147483647) {
        throw new ErrorApp(400, 'Cantidad total fuera de rango.');
      }

      total += subtotal;
      cantidad += unidades;
      detalles.push({ productoId, nombre: producto.nombre, precio, unidades, subtotal });
    }

    const nombre = detalles.map((detalle) => `${detalle.nombre} x${detalle.unidades}`).join(', ').slice(0, 120);
    const { rows } = await cliente.query(
      `INSERT INTO pedidos (usuario_id, nombre, total, cantidad, entrega, direccion)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [usuarioId, nombre, total, cantidad, entrega, direccion ?? null]
    );
    const pedidoId = rows[0].id;

    for (const detalle of detalles) {
      await cliente.query(
        `INSERT INTO pedido_detalles
         (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [pedidoId, detalle.productoId, detalle.nombre, detalle.precio, detalle.unidades, detalle.subtotal]
      );
      await cliente.query(
        'UPDATE productos SET stock = stock - $1 WHERE id = $2',
        [detalle.unidades, detalle.productoId]
      );
    }

    const pedido = await buscarPorId(pedidoId, cliente);
    if (clave) await cliente.query('UPDATE pedido_operaciones SET resultado = $1 WHERE usuario_id = $2 AND clave = $3', [JSON.stringify(pedido.aPublico()), usuarioId, clave]);
    await cliente.query('COMMIT');
    return pedido;
  } catch (err) {
    try { await cliente.query('ROLLBACK'); } catch { descartar = true; }
    throw err;
  } finally {
    cliente.release(descartar);
  }
}

async function actualizar(id, cambios) {
  const cliente = await pool.connect();
  let descartar = false;
  try {
    await cliente.query('BEGIN');
    const { rows } = await cliente.query('SELECT entrega, direccion FROM pedidos WHERE id = $1 FOR UPDATE', [id]);
    if (!rows[0]) {
      await cliente.query('COMMIT');
      return null;
    }
    const entrega = cambios.entrega ?? rows[0].entrega;
    if (entrega === 'retiro' && cambios.direccion != null) throw new ErrorApp(400, 'Retiro no requiere direccion.');
    const direccion = entrega === 'retiro' ? null : cambios.direccion === undefined ? rows[0].direccion : cambios.direccion;
    if (entrega === 'envio' && !direccion) throw new ErrorApp(400, 'El envío requiere direccion.');
    await cliente.query('UPDATE pedidos SET entrega = $1, direccion = $2 WHERE id = $3', [entrega, direccion, id]);
    const pedido = await buscarPorId(id, cliente);
    await cliente.query('COMMIT');
    return pedido;
  } catch (error) {
    try { await cliente.query('ROLLBACK'); } catch { descartar = true; }
    throw error;
  } finally {
    cliente.release(descartar);
  }
}

async function eliminar(id) {
  const { rowCount } = await pool.query('DELETE FROM pedidos WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { listar, listarPorUsuario, buscarPorId, buscarPorIdDeUsuario, crear, actualizar, eliminar };