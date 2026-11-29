const ErrorApp = require('../utils/errores');
const { seleccionarEntrada } = require('./campos.dto');

const idMaximo = 2147483647;
const maximoItems = 100;

function entradaPedido(datos, creacion, usuarioAutenticadoId) {
  const camposPermitidos = creacion
    ? ['usuarioId', 'items', 'productoId', 'cantidad', 'entrega', 'direccion']
    : ['entrega', 'direccion'];
  const entrada = seleccionarEntrada(datos, camposPermitidos);
  const cambios = { ...entrada };
  if (!creacion && Object.keys(cambios).length === 0) {
    throw new ErrorApp(400, 'Indica al menos un campo para actualizar.');
  }
  if (creacion) {
    cambios.usuarioId = usuarioAutenticadoId;
    if (!Number.isInteger(usuarioAutenticadoId) || usuarioAutenticadoId < 1 || usuarioAutenticadoId > idMaximo) {
      throw new ErrorApp(401, 'Usuario autenticado inválido.');
    }
    const tieneItems = Object.hasOwn(entrada, 'items');
    const tieneProducto = Object.hasOwn(entrada, 'productoId');
    const tieneCantidad = Object.hasOwn(entrada, 'cantidad');
    if (tieneItems && (tieneProducto || tieneCantidad)) {
      throw new ErrorApp(400, 'Utilice items o productoId/cantidad, no ambos.');
    }

    if (!tieneItems && (!tieneProducto || !tieneCantidad)) {
      throw new ErrorApp(400, 'Debe indicar items o productoId y cantidad.');
    }
    const items = tieneItems ? entrada.items : [{ productoId: entrada.productoId, cantidad: entrada.cantidad }];
    if (!Array.isArray(items) || items.length === 0) {
      throw new ErrorApp(400, 'Debe indicar items o productoId y cantidad.');
    }
    if (items.length > maximoItems) {
      throw new ErrorApp(400, 'Un pedido admite hasta 100 líneas de productos.');
    }
    const itemsValidados = items.map((valor) => {
      const item = seleccionarEntrada(valor, ['productoId', 'cantidad']);
      if (!Number.isInteger(item.productoId) || item.productoId < 1 || item.productoId > idMaximo ||
          !Number.isInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > idMaximo) {
        throw new ErrorApp(400, 'Cada item requiere productoId y cantidad enteros positivos.');
      }
      return item;
    });
    cambios.items = itemsValidados;
    delete cambios.productoId;
    delete cambios.cantidad;
    if (cambios.entrega === undefined) cambios.entrega = 'retiro';
  }

  if (cambios.entrega !== undefined && !['retiro', 'envio'].includes(cambios.entrega)) {
    throw new ErrorApp(400, 'entrega debe ser retiro o envio.');
  }
  if (cambios.direccion !== undefined && cambios.direccion !== null &&
      (typeof cambios.direccion !== 'string' || !cambios.direccion.trim() || cambios.direccion.includes('\u0000') || cambios.direccion.length > 500)) {
    throw new ErrorApp(400, 'direccion inválida.');
  }
  if (typeof cambios.direccion === 'string') cambios.direccion = cambios.direccion.trim();
  if (creacion && cambios.entrega === 'envio' && !cambios.direccion) {
    throw new ErrorApp(400, 'El envío requiere direccion.');
  }
  if (cambios.entrega === 'retiro' && cambios.direccion) {
    throw new ErrorApp(400, 'Retiro no requiere direccion.');
  }
  return cambios;
}

function entradaCreacion(datos, usuarioAutenticadoId) {
  return entradaPedido(datos, true, usuarioAutenticadoId);
}

function entradaActualizacion(datos) {
  return entradaPedido(datos, false);
}

function salidaItem(item) {
  return {
    productoId: item.productoId,
    nombre: item.nombre,
    precioUnitario: item.precioUnitario,
    cantidad: item.cantidad,
    subtotal: item.subtotal
  };
}

function salida(pedido) {
  return {
    id: pedido.id,
    usuarioId: pedido.usuarioId,
    nombre: pedido.nombre,
    total: pedido.total,
    cantidad: pedido.cantidad,
    entrega: pedido.entrega,
    direccion: pedido.direccion,
    items: (pedido.items || []).map(salidaItem)
  };
}

module.exports = { entradaCreacion, entradaActualizacion, salida };