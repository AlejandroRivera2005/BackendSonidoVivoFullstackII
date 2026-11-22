const usuarioRepository = require('../repositories/usuario.repository');
const ErrorApp = require('../utils/errores');
const { hashearPassword } = require('../utils/hash');
const { validarRegistro, validarActualizacion } = require('../utils/validaciones');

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

async function crearUsuario(datos = {}, opciones = {}) {
  const esAdmin = opciones.administrador === true;
  const rol = esAdmin ? (datos.rol ?? 'cliente') : 'cliente';
  if (!['cliente', 'admin'].includes(rol)) throw new ErrorApp(400, 'Rol inválido.', { rol: 'Selecciona cliente o admin.' });
  const errores = validarRegistro(datos);
  if (Object.keys(errores).length > 0) {
    throw new ErrorApp(400, 'Datos inválidos.', errores);
  }

  const email = datos.email.trim().toLowerCase();
  if (await usuarioRepository.buscarPorEmail(email)) throw errorDuplicado();

  try {
    const nuevo = await usuarioRepository.crear({
      nombre: datos.nombre.trim(),
      email,
      passwordHash: hashearPassword(datos.password),
      rol
    });
    return nuevo.aPublico();
  } catch (err) {
    if (err.code === codigoDuplicado) throw errorDuplicado();
    throw err;
  }
}

async function actualizarUsuario(id, datos = {}, actorId = null) {
  if (datos.rol !== undefined && !['cliente', 'admin'].includes(datos.rol)) {
    throw new ErrorApp(400, 'Rol inválido.', { rol: 'Selecciona cliente o admin.' });
  }
  if (datos.rol !== undefined && Number(id) === Number(actorId)) {
    const propio = await usuarioRepository.buscarPorId(id);
    if (propio && propio.rol !== datos.rol) throw new ErrorApp(409, 'No puedes cambiar tu propio rol.');
  }
  if (!(await usuarioRepository.buscarPorId(id))) throw new ErrorApp(404, 'Usuario no encontrado.');

  const datosValidacion = { ...datos };
  if (datosValidacion.password === '') delete datosValidacion.password;
  const errores = validarActualizacion(datosValidacion);
  if (Object.keys(errores).length > 0) {
    throw new ErrorApp(400, 'Datos inválidos.', errores);
  }

  const cambios = {};
  if (datos.nombre !== undefined) cambios.nombre = datos.nombre.trim();
  if (datos.email !== undefined) {
    const email = datos.email.trim().toLowerCase();
    const existente = await usuarioRepository.buscarPorEmail(email);
    if (existente && existente.id !== id) throw errorDuplicado();
    cambios.email = email;
  }
  if (datos.password !== undefined && datos.password !== '') cambios.passwordHash = hashearPassword(datos.password);
  if (datos.rol !== undefined) cambios.rol = datos.rol;

  try {
    const actualizado = await usuarioRepository.actualizar(id, cambios, actorId);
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