const productoRepository = require('../repositories/producto.repository');
const ErrorApp = require('../utils/errores');
const ProductoDTO = require('../dto/producto.dto');

async function listarProductos() {
  const productos = await productoRepository.listar();

  return productos.map(
    (producto) => producto.aPublico()
  );
}

async function obtenerProducto(id) {
  const producto = await productoRepository.buscarPorId(id);

  if (!producto) {
    throw new ErrorApp(
      404,
      'Producto no encontrado.'
    );
  }

  return producto.aPublico();
}

async function obtenerImagen(version) {
  const formatoUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof version !== 'string' ||
    !formatoUuid.test(version)
  ) {
    throw new ErrorApp(
      400,
      'Identificador de imagen inválido.'
    );
  }

  const imagen = await productoRepository.buscarImagen(version);

  if (!imagen) {
    throw new ErrorApp(
      404,
      'Imagen no encontrada.'
    );
  }

  return ProductoDTO.salidaImagen(imagen);
}

async function crearProducto(datos) {
  const { cambios, archivo } = ProductoDTO.entradaCreacion(datos);

  const nuevo = await productoRepository.crear(
    cambios,
    archivo
  );

  return nuevo.aPublico();
}

async function actualizarProducto(id, datos) {
  const { cambios, archivo } = ProductoDTO.entradaActualizacion(datos);

  const actualizado = await productoRepository.actualizar(
    id,
    cambios,
    archivo
  );

  if (!actualizado) {
    throw new ErrorApp(
      404,
      'Producto no encontrado.'
    );
  }

  return actualizado.aPublico();
}

async function eliminarProducto(id) {
  if (!(await productoRepository.eliminar(id))) {
    throw new ErrorApp(
      404,
      'Producto no encontrado.'
    );
  }
}

module.exports = {
  listarProductos,
  obtenerProducto,
  obtenerImagen,
  crearProducto,
  actualizarProducto,
  eliminarProducto
};