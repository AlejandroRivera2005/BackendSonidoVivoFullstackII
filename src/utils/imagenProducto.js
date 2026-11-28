const ErrorApp = require('./errores');

const maximoBytes = 2 * 1024 * 1024;
const imagenesGaleria = new Set([
  '/img/guitarra.jpg', '/img/bajo.jpg', '/img/bateria.jpg',
  '/img/teclado.jpg', '/img/parlante.jpg'
]);

function esImagenGaleria(valor) {
  return imagenesGaleria.has(valor);
}

function leerImagenArchivo(valor) {
  const invalida = () => new ErrorApp(400, 'La imagen debe ser JPG, PNG o WebP y pesar hasta 2 MiB.');
  if (typeof valor !== 'string' || valor.length > Math.ceil(maximoBytes / 3) * 4 + 32) throw invalida();
  const partes = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(valor);
  if (!partes || partes[2].length % 4 !== 0) throw invalida();
  const mime = partes[1];
  const contenido = Buffer.from(partes[2], 'base64');
  if (!contenido.length || contenido.length > maximoBytes || contenido.toString('base64') !== partes[2]) throw invalida();
  const jpeg = contenido.length >= 5 && contenido[0] === 255 && contenido[1] === 216 && contenido[2] === 255 && contenido[contenido.length - 2] === 255 && contenido[contenido.length - 1] === 217;
  const png = contenido.length >= 33 && contenido.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && contenido.toString('ascii', 12, 16) === 'IHDR';
  const webp = contenido.length >= 20 && contenido.toString('ascii', 0, 4) === 'RIFF' && contenido.toString('ascii', 8, 12) === 'WEBP' && contenido.readUInt32LE(4) === contenido.length - 8 && ['VP8 ', 'VP8L', 'VP8X'].includes(contenido.toString('ascii', 12, 16));
  if (!(mime === 'image/jpeg' && jpeg || mime === 'image/png' && png || mime === 'image/webp' && webp)) throw invalida();
  return { mime, contenido };
}

module.exports = { esImagenGaleria, leerImagenArchivo };