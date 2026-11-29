const ErrorApp = require('../utils/errores');
const { esImagenGaleria, leerImagenArchivo } = require('../utils/imagenProducto');
const { validarObjeto } = require('./campos.dto');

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

function entrada(datos, creacion) {
  validarObjeto(datos);
  if (!creacion && Object.keys(datos).length === 0) {
    throw new ErrorApp(400, 'Indica al menos un campo para actualizar.');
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
      if (!Object.hasOwn(datos, campo) || datos[campo] === undefined) {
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

function entradaCreacion(datos) {
  return entrada(datos, true);
}

function entradaActualizacion(datos) {
  return entrada(datos, false);
}

function salida(producto) {
  return {
    id: producto.id,
    nombre: producto.nombre,
    precio: producto.precio,
    categoria: producto.categoria,
    stock: producto.stock,
    descripcion: producto.descripcion,
    imagen: producto.imagen,
    precioAnterior: producto.precioAnterior
  };
}

function salidaImagen(imagen) {
  return { mime: imagen.mime, contenido: imagen.contenido };
}

module.exports = { entradaCreacion, entradaActualizacion, salida, salidaImagen };