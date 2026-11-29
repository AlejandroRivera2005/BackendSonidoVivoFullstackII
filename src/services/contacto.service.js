const repositorio = require('../repositories/contacto.repository');
const ContactoDTO = require('../dto/contacto.dto');

async function crear(entrada) {
  const datos = ContactoDTO.entradaCreacion(entrada);
  const contacto = await repositorio.crear(datos);
  return ContactoDTO.salidaCreacion(contacto);
}

async function listar() {
  const contactos = await repositorio.listar();
  return contactos.map(ContactoDTO.salida);
}

module.exports = { crear, listar };