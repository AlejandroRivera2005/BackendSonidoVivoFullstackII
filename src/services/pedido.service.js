const pedidoRepository = require('../repositories/pedido.repository');
const ErrorApp = require('../utils/errores');
const PedidoDTO = require('../dto/pedido.dto');

async function listarPedidos() {
  const pedidos = await pedidoRepository.listar();
  return pedidos.map((pedido) => pedido.aPublico());
}

async function listarPedidosDeUsuario(usuarioId) {
  const pedidos = await pedidoRepository.listarPorUsuario(usuarioId);
  return pedidos.map((pedido) => pedido.aPublico());
}

async function obtenerPedido(id, usuario) {
  if (!usuario) throw new ErrorApp(401, 'Falta usuario autenticado.');
  const pedido = usuario.rol === 'admin'
    ? await pedidoRepository.buscarPorId(id)
    : await pedidoRepository.buscarPorIdDeUsuario(id, usuario.id);
  if (!pedido) throw new ErrorApp(404, 'Pedido no encontrado.');
  return pedido.aPublico();
}

async function crearPedido(datos, clave, usuarioAutenticadoId) {
  if (clave !== undefined && !/^[A-Za-z0-9_-]{16,128}$/.test(clave)) throw new ErrorApp(400, 'Idempotency-Key inválida.');
  const nuevo = await pedidoRepository.crear(PedidoDTO.entradaCreacion(datos, usuarioAutenticadoId), clave);
  return nuevo.aPublico();
}

async function actualizarPedido(id, datos) {
  const cambios = PedidoDTO.entradaActualizacion(datos);
  const actualizado = await pedidoRepository.actualizar(id, cambios);
  if (!actualizado) throw new ErrorApp(404, 'Pedido no encontrado.');
  return actualizado.aPublico();
}

async function eliminarPedido(id) {
  if (!(await pedidoRepository.eliminar(id))) throw new ErrorApp(404, 'Pedido no encontrado.');
}

module.exports = {
  listarPedidos,
  listarPedidosDeUsuario,
  obtenerPedido,
  crearPedido,
  actualizarPedido,
  eliminarPedido
};