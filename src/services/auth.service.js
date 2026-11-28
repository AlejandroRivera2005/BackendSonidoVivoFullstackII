const usuarioRepository = require('../repositories/usuario.repository');
const usuarioService = require('./usuario.service');
const ErrorApp = require('../utils/errores');
const { verificarPassword } = require('../utils/hash');
const { firmarToken } = require('../utils/jwt');
const { validarLogin } = require('../utils/validaciones');

function conToken(usuario) {
  const { token, expiraEn } = firmarToken(usuario);
  return { usuario: usuario.aPublico(), token, tipo: 'Bearer', expiraEn };
}

async function registrar(datos) {
  const creado = await usuarioService.crearUsuario(datos);
  const usuario = await usuarioRepository.buscarPorId(creado.id);
  if (!usuario) throw new ErrorApp(401, 'La cuenta ya no existe.');
  return conToken(usuario);
}

async function iniciarSesion(datos = {}) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new ErrorApp(400, 'El cuerpo debe ser un objeto JSON.');
  const errores = validarLogin(datos);
  if (Object.keys(errores).length > 0) {
    throw new ErrorApp(400, 'Datos inválidos.', errores);
  }

  const usuario = await usuarioRepository.buscarPorEmail(datos.email);
  if (!usuario || !(await verificarPassword(datos.password, usuario.passwordHash))) {
    throw new ErrorApp(401, 'Correo o contraseña incorrectos.');
  }
  return conToken(usuario);
}

async function perfil(id) {
  return usuarioService.obtenerUsuario(id);
}

module.exports = { registrar, iniciarSesion, perfil };