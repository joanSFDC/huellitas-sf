// Pruebas unitarias de las piezas puras de scripts/sdo. Ejecutar con:
//   node --test scripts/sdo/test/unitarias.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planUsuarios, motivoProteccion } from '../lib/usuarios.mjs';
import { valoresATexto } from '../lib/sf.mjs';
import { leerCsv } from '../lib/csv.mjs';
import { parsearArgumentos } from '../lib/cli.mjs';

const RAIZ_SDO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const usuarioBase = (extra = {}) => ({
  Id: '005AAA',
  Name: 'Usuario Prueba',
  Username: 'prueba@cliente.example',
  Email: 'prueba@cliente.example',
  IsActive: true,
  UserType: 'Standard',
  LastLoginDate: null,
  Profile: { Name: 'SDO-Sales', PermissionsModifyAllData: false },
  ...extra
});

const datosVacios = () => ({
  usuarios: [],
  conPermisosProtegidos: new Set(),
  administradoras: new Set(),
  veterinarios: new Set()
});

test('un usuario de plantilla sin login ni permisos se puede desactivar', () => {
  const plan = planUsuarios({ ...datosVacios(), usuarios: [usuarioBase()] }, { fase: 'internos' });
  assert.equal(plan.desactivar.length, 1);
  assert.equal(plan.protegidos.length, 0);
});

test('los administradores nunca se desactivan', () => {
  const admin = usuarioBase({ Id: '005ADM', Profile: { Name: 'System Administrator', PermissionsModifyAllData: true } });
  const plan = planUsuarios({ ...datosVacios(), usuarios: [admin] }, { fase: 'internos' });
  assert.equal(plan.desactivar.length, 0);
  assert.match(plan.protegidos[0].motivo, /administrador|no es de plantilla/);
});

test('un perfil con Modify All Data se protege aunque tenga perfil de plantilla', () => {
  const u = usuarioBase({ Profile: { Name: 'SDO-Sales', PermissionsModifyAllData: true } });
  assert.equal(motivoProteccion(u, datosVacios(), [], ''), 'administrador');
});

test('un usuario que ya inicio sesion queda protegido', () => {
  const u = usuarioBase({ LastLoginDate: '2026-01-15T10:00:00.000Z' });
  assert.match(motivoProteccion(u, datosVacios(), [], ''), /inicio de sesion/);
});

test('un usuario ya inactivo no se toca', () => {
  assert.equal(motivoProteccion(usuarioBase({ IsActive: false }), datosVacios(), [], ''), 'ya esta inactivo');
});

test('el usuario de la CLI nunca se toca', () => {
  const u = usuarioBase({ Username: 'cli@cliente.example' });
  assert.equal(motivoProteccion(u, datosVacios(), [], 'cli@cliente.example'), 'es el usuario de la CLI');
});

test('usuarios del equipo Huellitas quedan protegidos por dominio', () => {
  const u = usuarioBase({ Username: 'ana@huellitas.com' });
  assert.equal(motivoProteccion(u, datosVacios(), [], ''), 'usuario del equipo Huellitas');
});

test('integraciones y sistemas (UserType distinto de Standard/Partner) quedan protegidos', () => {
  const u = usuarioBase({ UserType: 'AutomatedProcess', Profile: { Name: 'SDO-Sales', PermissionsModifyAllData: false } });
  assert.match(motivoProteccion(u, datosVacios(), [], ''), /integracion o sistema/);
});

test('un perfil que no es de plantilla queda protegido', () => {
  const u = usuarioBase({ Profile: { Name: 'Perfil Real Cliente', PermissionsModifyAllData: false } });
  assert.match(motivoProteccion(u, datosVacios(), [], ''), /no es de plantilla/);
});

test('permisos, administradoras y veterinarios de Huellitas protegen al usuario', () => {
  const u = usuarioBase({ Id: '005X' });
  const conPermiso = { ...datosVacios(), conPermisosProtegidos: new Set(['005X']) };
  const administra = { ...datosVacios(), administradoras: new Set(['005X']) };
  const vete = { ...datosVacios(), veterinarios: new Set(['005X']) };
  assert.match(motivoProteccion(u, conPermiso, [], ''), /permission set/);
  assert.match(motivoProteccion(u, administra, [], ''), /administradora/);
  assert.match(motivoProteccion(u, vete, [], ''), /veterinario/);
});

test('--excluir-usuarios protege los usernames indicados', () => {
  const u = usuarioBase({ Username: 'juan@cliente.example' });
  assert.match(motivoProteccion(u, datosVacios(), ['juan@cliente.example'], ''), /excluir-usuarios/);
});

test('la fase separa usuarios externos (no Standard) de internos (Standard)', () => {
  const interno = usuarioBase({ Id: '005I', UserType: 'Standard' });
  const externo = usuarioBase({ Id: '005E', UserType: 'PowerPartner', Profile: { Name: 'SDO-Partners', PermissionsModifyAllData: false } });
  const datos = { ...datosVacios(), usuarios: [interno, externo] };
  const soloExternos = planUsuarios(datos, { fase: 'externos' });
  const soloInternos = planUsuarios(datos, { fase: 'internos' });
  assert.deepEqual(soloExternos.desactivar.map((u) => u.Id), ['005E']);
  assert.deepEqual(soloInternos.desactivar.map((u) => u.Id), ['005I']);
});

test('valoresATexto: texto entre comillas, numeros y booleanos sin comillas, nulos omitidos', () => {
  const texto = valoresATexto({ Name: 'Hogar Prueba', Capacidad: 4, Activo: false, Nota: undefined, Otro: null });
  assert.equal(texto, "Name='Hogar Prueba' Capacidad=4 Activo=false");
});

test('valoresATexto rechaza comillas simples para no romper el comando', () => {
  assert.throws(() => valoresATexto({ Name: "O'Brien" }), /comilla simple/);
});

test('leerCsv respeta comas dentro de comillas y comillas escapadas', () => {
  const filas = leerCsv('Nombre,Direccion\n"Sede, Norte","Calle ""1"""\n');
  assert.deepEqual(filas, [{ Nombre: 'Sede, Norte', Direccion: 'Calle "1"' }]);
});

test('parsearArgumentos exige --org y valida la fecha', () => {
  assert.match(parsearArgumentos([]).errores.join(' '), /Falta --org/);
  assert.match(parsearArgumentos(['--org', 'x', '--creado-antes-de', '09/12/2026']).errores.join(' '), /AAAA-MM-DD/);
  const ok = parsearArgumentos(['--org', 'x', '--ejecutar', '--creado-antes-de', '2026-12-01']);
  assert.equal(ok.ejecutar, true);
  assert.equal(ok.creadoAntesDe, '2026-12-01');
  assert.equal(ok.errores.length, 0);
});

test('parsearArgumentos rechaza banderas desconocidas', () => {
  assert.match(parsearArgumentos(['--org', 'x', '--borrar-todo']).errores.join(' '), /desconocido/);
});

test('ningun script ni lib borra registros de User (regla dura)', () => {
  const archivos = [];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'test' && e.name !== 'logs') recorrer(ruta); }
      else if (e.name.endsWith('.mjs')) archivos.push(ruta);
    }
  };
  recorrer(RAIZ_SDO);
  const prohibidos = [
    /borrar\w*\(\s*(?:org\s*,\s*)?'User'/,
    /sobject:\s*'User'[^}]*\}\s*\)/,
    /borrarPlanos\('User'/,
    /data delete[^\n]*User/
  ];
  for (const f of archivos) {
    const texto = fs.readFileSync(f, 'utf8');
    for (const re of prohibidos) assert.doesNotMatch(texto, re, `${path.basename(f)} intenta borrar User`);
  }
  assert.ok(archivos.length > 5, 'se esperaban archivos .mjs en scripts/sdo');
});

test('si no se pudieron leer las referencias de usuarios, no se desactiva a nadie', async () => {
  const { desactivarUsuarios } = await import('../lib/usuarios.mjs');
  const avisos = [];
  const log = {
    ejecutar: true,
    info: (e, m) => avisos.push(`${e} ${m}`),
    contar: () => {},
    accion: () => avisos.push('ACCION'),
    advertencia: () => {}
  };
  const datos = { ...datosVacios(), usuarios: [usuarioBase()], referenciasCompletas: false };
  const r = await desactivarUsuarios({ org: 'x', log, datos, fase: 'internos', excluidos: [], cliUsername: '' });
  assert.equal(r.desactivados, 0);
  assert.ok(avisos.some((a) => a.startsWith('BLOQUEADO')));
  assert.ok(!avisos.includes('ACCION'));
});
