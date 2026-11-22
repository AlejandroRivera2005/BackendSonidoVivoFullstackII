'use strict';

require('dotenv').config();
const readline = require('node:readline');
const { Writable } = require('node:stream');
const { pool } = require('../src/config/db');
const usuarios = require('../src/repositories/usuario.repository');
const usuarioService = require('../src/services/usuario.service');
const { validarRegistro } = require('../src/utils/validaciones');

function preguntar(pregunta, ocultar = false) {
  return new Promise((resolve) => {
    let silenciar = false;
    const salida = new Writable({
      write(chunk, encoding, callback) {
        if (!silenciar) process.stdout.write(chunk);
        callback();
      }
    });
    const rl = readline.createInterface({ input: process.stdin, output: salida, terminal: true });
    rl.question(pregunta, (respuesta) => {
      silenciar = false;
      rl.close();
      if (ocultar) process.stdout.write('\n');
      resolve(respuesta);
    });
    if (ocultar) silenciar = true;
  });
}

async function main() {
  if (!process.stdin.isTTY) throw new Error('Ejecuta este comando en una terminal interactiva.');
  const nombre = (await preguntar('Nombre del administrador: ')).trim();
  const email = (await preguntar('Correo del administrador: ')).trim().toLowerCase();
  const password = await preguntar('Contraseña nueva (mínimo 12 caracteres): ', true);
  const confirmacion = await preguntar('Repite la contraseña: ', true);

  if (password !== confirmacion) throw new Error('Las contraseñas no coinciden.');
  if (password.length < 12) throw new Error('La contraseña debe tener al menos 12 caracteres.');
  const errores = validarRegistro({ nombre, email, password });
  if (Object.keys(errores).length) throw new Error(`Datos inválidos: ${Object.values(errores).join(' ')}`);

  const existente = await usuarios.buscarPorEmail(email);
  if (existente) {
    if (existente.rol !== 'admin') {
      throw new Error('El correo ya pertenece a una cuenta no administrativa. No se cambiará su rol automáticamente.');
    }
    await usuarioService.actualizarUsuario(existente.id, { password });
    console.log(`Contraseña actualizada para el administrador ${email}.`);
    return;
  }

  const creado = await usuarioService.crearUsuario({ nombre, email, password });
  const administrador = await usuarios.asignarRol(creado.id, 'admin');
  if (!administrador) throw new Error('No se pudo asignar el rol de administrador.');
  console.log(`Administrador creado: ${administrador.email} (id ${administrador.id}).`);
}

main()
  .catch((error) => { console.error('Error:', error.message); process.exitCode = 1; })
  .finally(() => pool.end());
