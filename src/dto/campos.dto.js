const ErrorApp = require('../utils/errores');

function validarObjeto(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw new ErrorApp(400, 'El cuerpo debe ser un objeto JSON.');
  }
}

function seleccionarEntrada(datos, permitidos) {
  validarObjeto(datos);
  const entrada = {};
  for (const campo of Object.keys(datos)) {
    if (!permitidos.includes(campo)) {
      throw new ErrorApp(400, 'Campo no permitido en la solicitud.');
    }
    entrada[campo] = datos[campo];
  }
  return entrada;
}

module.exports = { validarObjeto, seleccionarEntrada };