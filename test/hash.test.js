const test = require('node:test');
const assert = require('node:assert/strict');
const { hashearPassword, verificarPassword } = require('../src/utils/hash');

test('un hash generado por el backend se valida correctamente', () => {
  const password = 'ClaveSeguraTemporal123!';
  const hash = hashearPassword(password);
  assert.match(hash, /^[0-9a-f]{32}:[0-9a-f]{64}$/);
  assert.equal(verificarPassword(password, hash), true);
  assert.equal(verificarPassword('otra', hash), false);
});

test('un hash bcrypt no se acepta por accidente como hash SHA-256', () => {
  assert.equal(verificarPassword('clave', '$2b$10$' + 'x'.repeat(53)), false);
});
