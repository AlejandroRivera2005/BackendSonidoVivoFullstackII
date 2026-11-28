function limitar(maximo, ventanaMs) {
  const intentos = new Map();
  const maxClaves = 10000;
  return (req, res, next) => {
    const ahora = Date.now();
    for (const [clave, valor] of intentos) if (valor.fin <= ahora) intentos.delete(clave);
    const clave = req.ip || req.socket.remoteAddress || 'desconocido';
    let valor = intentos.get(clave);
    if (!valor) {
      if (intentos.size >= maxClaves) return res.status(429).json({ error: 'Demasiadas solicitudes. Intenta más tarde.' });
      valor = { total: 0, fin: ahora + ventanaMs };
      intentos.set(clave, valor);
    }
    if (valor.total >= maximo) {
      res.set('Retry-After', String(Math.ceil((valor.fin - ahora) / 1000)));
      return res.status(429).json({ error: 'Demasiados intentos. Intenta más tarde.' });
    }
    valor.total += 1;
    next();
  };
}

module.exports = { limitar };