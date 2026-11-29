const { seleccionarEntrada } = require('./campos.dto');
const ErrorApp = require('../utils/errores');
const { validarRegistro, validarActualizacion } = require('../utils/validaciones');

function normalizar(datos) {
  if (datos.nombre !== undefined) datos.nombre = datos.nombre.trim();
  if (datos.email !== undefined) datos.email = datos.email.trim().toLowerCase();
  return datos;
}

function comprobar(datos, errores) {
  if (Object.keys(errores).length) throw new ErrorApp(400, 'Datos inválidos.', errores);
  return normalizar(datos);
}

function comprobarRol(datos) {
  if (Object.hasOwn(datos, 'rol') && !['cliente', 'admin'].includes(datos.rol)) {
    throw new ErrorApp(400, 'Rol inválido.', { rol: 'Selecciona cliente o admin.' });
  }
}

function entradaRegistro(datos) {
  const entrada = seleccionarEntrada(datos, ['nombre', 'email', 'password']);
  return comprobar(entrada, validarRegistro(entrada));
}

function entradaCreacion(datos) {
  const entrada = seleccionarEntrada(datos, ['nombre', 'email', 'password', 'rol']);
  comprobarRol(entrada);
  return comprobar(entrada, validarRegistro(entrada));
}

function entradaActualizacion(datos) {
  const entrada = seleccionarEntrada(datos, ['nombre', 'email', 'password', 'rol']);
  comprobarRol(entrada);
  if (entrada.password === '') delete entrada.password;
  if (Object.keys(entrada).length === 0) {
    throw new ErrorApp(400, 'Indica al menos un campo para actualizar.');
  }
  return comprobar(entrada, validarActualizacion(entrada));
}

function salida(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol
  };
}

module.exports = { entradaRegistro, entradaCreacion, entradaActualizacion, salida };