const servicio = require('../services/contacto.service');

async function crear(req, res) {
  res.status(201).json(await servicio.crear(req.body));
}

async function listar(req, res) {
  res.json(await servicio.listar());
}

module.exports = { crear, listar };