const usuarioRepository = require('../repositories/usuario.repository');
const ErrorApp = require('../utils/errores');
const { hashearPassword } = require('../utils/hash');
const UsuarioDTO = require('../dto/usuario.dto');

const mensajeDuplicado = 'Ya existe un usuario registrado con este correo.';
const codigoDuplicado = '23505'; 

function errorDuplicado() {
  return new ErrorApp(409, mensajeDuplicado, { email: mensajeDuplicado });
}

async function listarUsuarios() {
  const usuarios = await usuarioRepository.listar();
  return usuarios.map((u) => u.aPublico());
}

async function obtenerUsuario(id) {
  const usuario = await usuarioRepository.buscarPorId(id);
  if (!usuario) throw new ErrorApp(404, 'Usuario no encontrado.');
  return usuario.aPublico();
}

async function crearUsuario(entrada, opciones = {}) {
  const esAdmin = opciones.administrador === true;
  const datos = esAdmin ? UsuarioDTO.entradaCreacion(entrada) : UsuarioDTO.entradaRegistro(entrada);
  const rol = esAdmin ? (datos.rol ?? 'cliente') : 'cliente';
  if (rol === 'admin' && datos.password.length < 12) {
    throw new ErrorApp(400, 'Datos inválidos.', { password: 'La contraseña de administrador debe tener al menos 12 caracteres.' });
  }

  const email = datos.email;
  if (await usuarioRepository.buscarPorEmail(email)) throw errorDuplicado();

  try {
    const nuevo = await usuarioRepository.crear({
      nombre: datos.nombre,
      email,
      passwordHash: await hashearPassword(datos.password),
      rol
    }, opciones.actorId);
    return nuevo.aPublico();
  } catch (err) {
    if (err.code === codigoDuplicado) throw errorDuplicado();
    if (err.codigoRol) throw new ErrorApp(409, err.message);
    throw err;
  }
}

async function actualizarUsuario(id, entrada, actorId = null) {
  const datos = UsuarioDTO.entradaActualizacion(entrada);
  const cambios = {};
  if (datos.nombre !== undefined) cambios.nombre = datos.nombre;
  if (datos.email !== undefined) {
    const email = datos.email;
    const existente = await usuarioRepository.buscarPorEmail(email);
    if (existente && existente.id !== id) throw errorDuplicado();
    cambios.email = email;
  }
  if (datos.password !== undefined) cambios.passwordHash = await hashearPassword(datos.password);
  if (datos.rol !== undefined) cambios.rol = datos.rol;

  try {
    const actualizado = await usuarioRepository.actualizar(id, cambios, actorId, (actual) => {
      const rolFinal = cambios.rol ?? actual.rol;
      if (rolFinal === 'admin' && (actual.rol !== 'admin' || cambios.passwordHash) && (typeof datos.password !== 'string' || datos.password.length < 12)) {
        throw new ErrorApp(400, 'Para asignar el rol admin o cambiar su contraseña, indica una contraseña nueva de al menos 12 caracteres.');
      }
    });
    if (!actualizado) throw new ErrorApp(404, 'Usuario no encontrado.');
    return actualizado.aPublico();
  } catch (err) {
    if (err.code === codigoDuplicado) throw errorDuplicado();
    if (err.codigoRol) throw new ErrorApp(409, err.message);
    throw err;
  }
}

async function eliminarUsuario(id, actorId) {
  try {
    if (!(await usuarioRepository.eliminar(id, actorId))) throw new ErrorApp(404, 'Usuario no encontrado.');
  } catch (err) {
    if (err.codigoRol) throw new ErrorApp(409, err.message);
    if (err.code === '23503') throw new ErrorApp(409, 'No se puede eliminar el usuario porque tiene pedidos asociados.');
    throw err;
  }
}

module.exports = {
  listarUsuarios,
  obtenerUsuario,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario
};