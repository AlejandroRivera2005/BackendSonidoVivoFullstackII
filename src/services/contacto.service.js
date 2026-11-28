const repositorio = require('../repositories/contacto.repository');
const ErrorApp = require('../utils/errores');
const { validarNombre, validarEmail } = require('../utils/validaciones');

async function crear(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new ErrorApp(400, 'El cuerpo debe ser un objeto JSON.');
  const errores = Object.fromEntries(Object.entries({ nombre: validarNombre(datos.nombre), email: validarEmail(datos.email) }).filter(([, mensaje]) => mensaje));
  if (typeof datos.mensaje !== 'string' || !datos.mensaje.trim() || datos.mensaje.length > 2000 || datos.mensaje.includes('\u0000')) errores.mensaje = 'El mensaje debe tener entre 1 y 2000 caracteres válidos.';
  if (Object.keys(errores).length) throw new ErrorApp(400, 'Datos inválidos.', errores);
  return repositorio.crear({ nombre: datos.nombre.trim(), email: datos.email.trim().toLowerCase(), mensaje: datos.mensaje.trim() });
}

module.exports = { crear, listar: repositorio.listar };