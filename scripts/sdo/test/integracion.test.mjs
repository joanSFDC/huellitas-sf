// Pruebas de integracion: ejecutan los scripts reales contra un `sf` falso (test/fixtures/sf-falso.mjs).
// Ejecutar con:  node --test scripts/sdo/test/integracion.test.mjs
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(AQUI, '..');
const FALSO = path.join(AQUI, 'fixtures', 'sf-falso.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdo-test-'));
const bin = path.join(dir, 'bin');
const estadoRuta = path.join(dir, 'estado.json');
let contador = 0;

before(() => {
  fs.mkdirSync(bin);
  // `sf` de mentira: un wrapper que llama a nuestro fixture con el mismo Node de la prueba.
  const sf = path.join(bin, 'sf');
  fs.writeFileSync(sf, `#!/bin/sh\nexec "${process.execPath}" "${FALSO}" "$@"\n`);
  fs.chmodSync(sf, 0o755);
});

const cargarEstado = () => JSON.parse(fs.readFileSync(estadoRuta, 'utf8'));
const guardarEstado = (e) => fs.writeFileSync(estadoRuta, JSON.stringify(e));

function estadoInicial(registros = {}) {
  guardarEstado({ registros, contador: 0 });
}

// Ejecuta un script. Devuelve { code, salida, log } donde log son las lineas de escritura del fake.
function correr(script, args = []) {
  const logRuta = path.join(dir, `sf-${++contador}.log`);
  fs.writeFileSync(logRuta, '');
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, script), '--org', 'qa-test', ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${bin}${path.delimiter}${process.env.PATH}`,
      FAKE_SF_STATE: estadoRuta,
      FAKE_SF_LOG: logRuta,
      HUELLITAS_SIN_LOG: '1'
    }
  });
  const log = fs.readFileSync(logRuta, 'utf8').split('\n').filter(Boolean);
  return { code: r.status, salida: r.stdout + r.stderr, log };
}

const escrituras = (log) => log.filter((l) => /^(CREAR|ACTUALIZAR|BORRAR)/.test(l));

test('cargar-semilla sin --ejecutar simula y no escribe nada', () => {
  estadoInicial();
  const r = correr('cargar-semilla.mjs');
  assert.equal(r.code, 0, r.salida);
  assert.match(r.salida, /SIMULACIÓN/);
  assert.match(r.salida, /\[SIMULACIÓN\] \[CREAR\] Sede__c/);
  assert.equal(escrituras(r.log).length, 0);
});

test('cargar-semilla --ejecutar es idempotente: la segunda corrida no crea nada', () => {
  estadoInicial();
  const primera = correr('cargar-semilla.mjs', ['--ejecutar']);
  assert.equal(primera.code, 0, primera.salida);
  assert.ok(primera.log.some((l) => l.startsWith('CREAR Sede__c')), 'la primera corrida deberia crear sedes');
  assert.ok(primera.log.some((l) => l.startsWith('CREAR Account')), 'la primera corrida deberia crear hogares');

  const segunda = correr('cargar-semilla.mjs', ['--ejecutar']);
  assert.equal(segunda.code, 0, segunda.salida);
  assert.equal(segunda.log.filter((l) => l.startsWith('CREAR')).length, 0, 'no debe insertar de nuevo');
  assert.match(segunda.salida, /\[EXISTE\] Sede__c/);
  assert.match(segunda.salida, /\[EXISTE\] Account/);
  assert.equal(segunda.log.filter((l) => l.startsWith('BORRAR')).length, 0);
});

test('cargar-semilla no borra nada aunque la org ya tenga datos', () => {
  estadoInicial();
  correr('cargar-semilla.mjs', ['--ejecutar']);
  const r = correr('cargar-semilla.mjs', ['--ejecutar']);
  assert.equal(r.log.filter((l) => l.startsWith('BORRAR')).length, 0);
});

function usuariosDePrueba() {
  return [
    {
      Id: '005HARRY', Name: 'Harry Long', Username: 'harry.long@test.example', Email: 'harry@example.com',
      IsActive: true, UserType: 'Standard', LastLoginDate: null,
      Profile: { Name: 'SDO-Sales', PermissionsModifyAllData: false }
    },
    {
      Id: '005ADMIN', Name: 'Admin Test', Username: 'admin.test@test.example', Email: 'admin@example.com',
      IsActive: true, UserType: 'Standard', LastLoginDate: null,
      Profile: { Name: 'System Administrator', PermissionsModifyAllData: true }
    },
    {
      Id: '005LUCIA', Name: 'Lucia Perez', Username: 'lucia@test.example', Email: 'lucia@example.com',
      IsActive: true, UserType: 'Standard', LastLoginDate: '2026-01-15T10:00:00.000Z',
      Profile: { Name: 'SDO-Sales', PermissionsModifyAllData: false }
    }
  ];
}

test('limpiar-plantilla en simulacion marca Harry, protege al administrador y a Lucia, y no escribe', () => {
  estadoInicial({ User: usuariosDePrueba() });
  const r = correr('limpiar-plantilla-sdo.mjs');
  assert.equal(r.code, 0, r.salida);
  assert.match(r.salida, /\[SIMULACIÓN\] \[ACTUALIZAR\] User 'Harry Long'/);
  assert.doesNotMatch(r.salida, /\[SIMULACIÓN\] \[ACTUALIZAR\] User 'Admin Test'/);
  assert.doesNotMatch(r.salida, /\[SIMULACIÓN\] \[ACTUALIZAR\] User 'Lucia Perez'/);
  assert.match(r.salida, /OMITIR.*Lucia Perez.*inicio de sesion/);
  assert.equal(escrituras(r.log).length, 0);
});

test('limpiar-plantilla --ejecutar desactiva solo al usuario de plantilla y nunca borra User', () => {
  estadoInicial({ User: usuariosDePrueba() });
  const r = correr('limpiar-plantilla-sdo.mjs', ['--ejecutar', '--solo', 'UsuariosInternos']);
  assert.equal(r.code, 0, r.salida);
  const usuarios = cargarEstado().registros.User;
  const harry = usuarios.find((u) => u.Id === '005HARRY');
  const admin = usuarios.find((u) => u.Id === '005ADMIN');
  const lucia = usuarios.find((u) => u.Id === '005LUCIA');
  assert.equal(String(harry.IsActive), 'false', 'Harry debe quedar inactivo');
  assert.equal(admin.IsActive, true, 'el administrador sigue activo');
  assert.equal(lucia.IsActive, true, 'Lucia (con login) sigue activa');
  assert.equal(usuarios.length, 3, 'ningun User se elimina');
  assert.equal(r.log.filter((l) => l.startsWith('BORRAR') && l.includes(' User')).length, 0);
});

test('limpiar-semilla en simulacion no escribe', () => {
  estadoInicial();
  correr('cargar-semilla.mjs', ['--ejecutar']);
  const r = correr('limpiar-semilla.mjs');
  assert.equal(r.code, 0, r.salida);
  assert.equal(escrituras(r.log).length, 0);
});

test('limpiar-semilla --ejecutar borra solo la semilla y deja registros ajenos', () => {
  estadoInicial({
    Account: [{ Id: '001AJENO', Name: 'Cliente Real', Description: 'nada que ver', RecordTypeId: 'x' }]
  });
  correr('cargar-semilla.mjs', ['--ejecutar']);
  const r = correr('limpiar-semilla.mjs', ['--ejecutar']);
  assert.equal(r.code, 0, r.salida);
  const cuentas = cargarEstado().registros.Account;
  assert.ok(cuentas.some((c) => c.Id === '001AJENO'), 'la cuenta ajena no se toca');
  assert.equal(cuentas.filter((c) => c.Description === 'QA-semilla-huellitas').length, 0, 'los hogares de la semilla se borran');
});

test('cargar-semilla no reutiliza un Individual ajeno con el mismo nombre', () => {
  estadoInicial({
    Individual: [{ Id: '0PKAJENO00000001', FirstName: 'Carolina', LastName: 'Méndez' }]
  });
  const r = correr('cargar-semilla.mjs', ['--ejecutar']);
  assert.equal(r.code, 0, r.salida);
  const estado = cargarEstado().registros;
  const ajeno = estado.Individual.find((i) => i.Id === '0PKAJENO00000001');
  assert.ok(ajeno, 'el Individual ajeno sigue existiendo');
  const contactoCarolina = estado.Contact.find((c) => c.FirstName === 'Carolina');
  assert.notEqual(contactoCarolina.IndividualId, '0PKAJENO00000001', 'la semilla no debe colgarse del Individual ajeno');
  assert.ok(estado.Individual.length >= 4, 'se crea un Individual nuevo para la semilla');
});

test('cargar-semilla no reutiliza un producto ajeno con el mismo ProductCode', () => {
  estadoInicial({
    Product2: [{ Id: '01tAJENO00000001', Name: 'Concentrado Senior 7+ (PROVISIONAL)', ProductCode: 'CON-SEN-7', Description: 'Producto provisional' }]
  });
  const r = correr('cargar-semilla.mjs', ['--ejecutar']);
  assert.equal(r.code, 0, r.salida);
  const productos = cargarEstado().registros.Product2;
  assert.ok(productos.some((p) => p.Id === '01tAJENO00000001'), 'el producto ajeno sigue intacto');
  const propios = productos.filter((p) => p.ProductCode === 'CON-SEN-7' && String(p.Description).startsWith('QA-semilla-huellitas'));
  assert.equal(propios.length, 1, 'la semilla crea su propio CON-SEN-7');
});
