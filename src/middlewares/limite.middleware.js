function limitar(maximo, ventanaMs) {
  const intentos = new Map();
  const maxClaves = 10000;
  let siguienteLimpieza = 0;
  return (req, res, next) => {
    const ahora = Date.now();
    if (ahora >= siguienteLimpieza) {
      for (const [clave, valor] of intentos) {
        if (valor.fin <= ahora) intentos.delete(clave);
      }
      siguienteLimpieza = ahora + 60000;
    }
    const clave = req.ip || req.socket.remoteAddress || 'desconocido';
    let valor = intentos.get(clave);
    if (valor && valor.fin <= ahora) {
      intentos.delete(clave);
      valor = undefined;
    }
    if (!valor) {
      if (intentos.size >= maxClaves) {
        res.set('Retry-After', String(Math.max(1, Math.ceil((siguienteLimpieza - ahora) / 1000))));
        return res.status(429).json({ error: 'Demasiadas solicitudes. Intenta más tarde.' });
      }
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