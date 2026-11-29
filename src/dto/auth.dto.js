const { seleccionarEntrada } = require('./campos.dto');
const UsuarioDTO = require('./usuario.dto');
const ErrorApp = require('../utils/errores');
const { validarLogin } = require('../utils/validaciones');

function entradaLogin(datos) {
  const entrada = seleccionarEntrada(datos, ['email', 'password']);
  const errores = validarLogin(entrada);
  if (Object.keys(errores).length) throw new ErrorApp(400, 'Datos inválidos.', errores);
  return { email: entrada.email.trim().toLowerCase(), password: entrada.password };
}

function salidaSesion(usuario, credenciales) {
  return {
    usuario: UsuarioDTO.salida(usuario),
    token: credenciales.token,
    tipo: 'Bearer',
    expiraEn: credenciales.expiraEn
  };
}

module.exports = { entradaLogin, salidaSesion };