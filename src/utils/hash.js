const crypto = require('node:crypto');
const scrypt = require('node:util').promisify(crypto.scrypt);

async function hashearPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('La contraseña debe ser una cadena no vacía.');
  }
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

async function verificarPassword(password, almacenado) {
  if (typeof password !== 'string' || typeof almacenado !== 'string') return false;
  const partes = almacenado.split(':');
  if (partes.length !== 3 || partes[0] !== 'scrypt' ||
      !/^[a-f0-9]{32}$/i.test(partes[1]) ||
      !/^[a-f0-9]{128}$/i.test(partes[2])) return false;
  const esperado = Buffer.from(partes[2], 'hex');
  const calculado = await scrypt(password, Buffer.from(partes[1], 'hex'), esperado.length);
  return crypto.timingSafeEqual(calculado, esperado);
}

module.exports = { hashearPassword, verificarPassword };