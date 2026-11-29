const { seleccionarEntrada } = require('./campos.dto');
const ErrorApp = require('../utils/errores');
const { validarNombre, validarEmail } = require('../utils/validaciones');

function entradaCreacion(entrada) {
  const datos = seleccionarEntrada(entrada, ['nombre', 'email', 'mensaje']);
  const errores = Object.fromEntries(Object.entries({ nombre: validarNombre(datos.nombre), email: validarEmail(datos.email) }).filter(([, mensaje]) => mensaje));
  if (typeof datos.mensaje !== 'string' || !datos.mensaje.trim() || datos.mensaje.length > 2000 || datos.mensaje.includes('\u0000')) errores.mensaje = 'El mensaje debe tener entre 1 y 2000 caracteres válidos.';
  if (Object.keys(errores).length) throw new ErrorApp(400, 'Datos inválidos.', errores);
  return { nombre: datos.nombre.trim(), email: datos.email.trim().toLowerCase(), mensaje: datos.mensaje.trim() };
}

function salidaCreacion(contacto) {
  return { id: contacto.id };
}

function salida(contacto) {
  return {
    id: contacto.id,
    nombre: contacto.nombre,
    email: contacto.email,
    mensaje: contacto.mensaje,
    creado_en: contacto.creado_en
  };
}

module.exports = { entradaCreacion, salidaCreacion, salida };