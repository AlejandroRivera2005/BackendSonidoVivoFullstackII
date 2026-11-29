const usuarioRepository = require('../repositories/usuario.repository');
const usuarioService = require('./usuario.service');
const ErrorApp = require('../utils/errores');
const { verificarPassword } = require('../utils/hash');
const { firmarToken } = require('../utils/jwt');
const AuthDTO = require('../dto/auth.dto');

const hashSimulado = `scrypt:${'0'.repeat(32)}:${'0'.repeat(128)}`;

function conToken(usuario) {
  return AuthDTO.salidaSesion(usuario, firmarToken(usuario));
}

async function registrar(datos) {
  const creado = await usuarioService.crearUsuario(datos);
  const usuario = await usuarioRepository.buscarPorId(creado.id);
  if (!usuario) throw new ErrorApp(401, 'La cuenta ya no existe.');
  return conToken(usuario);
}

async function iniciarSesion(entrada) {
  const datos = AuthDTO.entradaLogin(entrada);
  const usuario = await usuarioRepository.buscarPorEmail(datos.email);
  const coincide = await verificarPassword(datos.password, usuario?.passwordHash ?? hashSimulado);
  if (!usuario || !coincide) {
    throw new ErrorApp(401, 'Correo o contraseña incorrectos.');
  }
  return conToken(usuario);
}

async function perfil(id) {
  return usuarioService.obtenerUsuario(id);
}

module.exports = { registrar, iniciarSesion, perfil };