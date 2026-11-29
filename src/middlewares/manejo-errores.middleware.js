function manejarErrores(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La solicitud supera el tamaño permitido.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
  }
  if (err.code === '23514' && err.constraint === 'productos_precio_oferta_check') {
    return res.status(400).json({ error: 'El precio anterior debe ser mayor al precio de oferta.' });
  }
  if (err.code === '23503') {
    return res.status(409).json({ error: 'La operación no se puede completar porque existen registros relacionados o falta una referencia.' });
  }
  const candidato = err.status ?? err.statusCode;
  const status = Number.isInteger(candidato) && candidato >= 400 && candidato <= 599 ? candidato : 500;
  if (status >= 500) {
    const codigo = typeof err.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(err.code) ? err.code : 'INTERNO';
    console.error('Error interno de la API', { status, codigo });
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
  const cuerpo = { error: err.message || 'Solicitud inválida.' };
  if (err.detalles) cuerpo.detalles = err.detalles;
  return res.status(status).json(cuerpo);
}

module.exports = manejarErrores;