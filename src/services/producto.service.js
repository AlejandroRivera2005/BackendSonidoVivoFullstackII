const productoRepository = require('../repositories/producto.repository');
const ErrorApp = require('../utils/errores');
const { esImagenGaleria, leerImagenArchivo } = require('../utils/imagenProducto');

const camposObligatorios = [
  'nombre',
  'precio',
  'categoria',
  'stock',
  'descripcion'
];

const validadores = {
  nombre: (valor) =>
    typeof valor !== 'string' ||
    !valor.trim() ||
    valor.length > 120,

  precio: (valor) =>
    !Number.isSafeInteger(valor) ||
    valor < 0,

  categoria: (valor) =>
    typeof valor !== 'string' ||
    !valor.trim() ||
    valor.length > 80,

  stock: (valor) =>
    !Number.isInteger(valor) ||
    valor < 0 ||
    valor > 2147483647,

  descripcion: (valor) =>
    typeof valor !== 'string' ||
    !valor.trim(),

  imagen: (valor) =>
    typeof valor !== 'string' ||
    !esImagenGaleria(valor),

  imagenArchivo: (valor) =>
    typeof valor !== 'string' ||
    !valor,

  precioAnterior: (valor) =>
    valor !== null &&
    (!Number.isSafeInteger(valor) || valor < 0)
};

function validarProducto(datos, creacion) {
  if (
    !datos ||
    typeof datos !== 'object' ||
    Array.isArray(datos)
  ) {
    throw new ErrorApp(
      400,
      'El cuerpo debe ser un objeto JSON.'
    );
  }

  const errores = Object.create(null);
  const tieneGaleria = Object.hasOwn(datos, 'imagen');
  const tieneArchivo = Object.hasOwn(datos, 'imagenArchivo');

  for (const campo of Object.keys(datos)) {
    if (!Object.hasOwn(validadores, campo)) {
      errores[campo] = 'Campo no permitido.';
    } else if (
      validadores[campo](datos[campo]) ||
      (
        typeof datos[campo] === 'string' &&
        datos[campo].includes('\u0000')
      )
    ) {
      errores[campo] = 'Valor inválido.';
    }
  }

  if (creacion) {
    for (const campo of camposObligatorios) {
      if (datos[campo] === undefined) {
        errores[campo] = 'Campo obligatorio.';
      }
    }

    if (!tieneGaleria && !tieneArchivo) {
      errores.imagen =
        'Selecciona una imagen de la galería o carga un archivo.';
    }
  }

  if (tieneGaleria && tieneArchivo) {
    errores.imagen =
      'Selecciona únicamente un origen de imagen.';
  }

  if (
    datos.precioAnterior != null &&
    Number.isSafeInteger(datos.precio) &&
    datos.precioAnterior <= datos.precio
  ) {
    errores.precioAnterior =
      'El precio anterior debe ser mayor al precio de oferta.';
  }

  if (Object.keys(errores).length > 0) {
    throw new ErrorApp(
      400,
      'Datos inválidos.',
      errores
    );
  }

  const { imagenArchivo, ...campos } = datos;

  const cambios = Object.fromEntries(
    Object.entries(campos).map(([campo, valor]) => [
      campo,
      typeof valor === 'string' ? valor.trim() : valor
    ])
  );

  const archivo = tieneArchivo
    ? leerImagenArchivo(imagenArchivo)
    : null;

  return { cambios, archivo };
}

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

  return imagen;
}

async function crearProducto(datos = {}) {
  const { cambios, archivo } = validarProducto(
    datos,
    true
  );

  const nuevo = await productoRepository.crear(
    cambios,
    archivo
  );

  return nuevo.aPublico();
}

async function actualizarProducto(id, datos = {}) {
  const { cambios, archivo } = validarProducto(
    datos,
    false
  );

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