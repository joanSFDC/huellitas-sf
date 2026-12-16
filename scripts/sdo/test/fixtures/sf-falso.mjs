#!/usr/bin/env node
// Imitacion minima de `sf` para los tests de integracion.
// Estado en el archivo FAKE_SF_STATE (JSON: { registros: { Objeto: [registro...] } }).
// Cada comando de escritura queda anotado en FAKE_SF_LOG.
// Solo entiende lo que usan los scripts: org display, data query/create/update/delete, sobject describe.
// Las consultas son aproximadas: se filtran por igualdades simples (campo = valor); lo demas se ignora.
import fs from 'node:fs';

const RUTA_ESTADO = process.env.FAKE_SF_STATE;
const RUTA_LOG = process.env.FAKE_SF_LOG;
const args = process.argv.slice(2).filter((a) => a !== '--json');

const estado = fs.existsSync(RUTA_ESTADO)
  ? JSON.parse(fs.readFileSync(RUTA_ESTADO, 'utf8'))
  : { registros: {}, contador: 0 };
const guardar = () => fs.writeFileSync(RUTA_ESTADO, JSON.stringify(estado));
const anotar = (linea) => fs.appendFileSync(RUTA_LOG, linea + '\n');
const salir = (status, result, message = '') => {
  console.log(JSON.stringify({ status, result, message }));
  process.exit(status === 0 ? 0 : 1);
};
const valorDe = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

const CAMPOS_CONOCIDOS = [
  'Codigo__c', 'Ciudad__c', 'Cola__c', 'Urgencias_24h__c', 'Capacidad_Simultanea__c', 'Dias_Abiertos__c',
  'Hora_Apertura__c', 'Hora_Cierre__c', 'Direccion__c', 'Telefono__c', 'IsActive__c', 'Especie__c', 'Estado__c',
  'Hogar__c', 'Titular__c', 'Fecha_Nacimiento__c', 'Mascota__c', 'Sede__c', 'Inicio__c', 'Fin__c',
  'Valor_Cobrado__c', 'Tipo__c', 'Notas__c', 'Contacto__c', 'Clave__c', 'Plata_Desde__c', 'Oro_Desde__c',
  'Descuento_Bronce__c', 'Descuento_Plata__c', 'Descuento_Oro__c', 'Puntos_Muestra__c', 'IndividualId',
  'MobilePhone', 'OtherPhone', 'Description', 'Valor_Mensual__c', 'Status', 'Puntos_Canje__c', 'ProductCode', 'Family',
  'BillingCity', 'RecordTypeId', 'CurrencyIsoCode', 'PurchaseDate', 'UsageEndDate'
];

// Convierte el texto de --values (k='v' k=1 k=true) a objeto.
function parsearValores(texto) {
  const salida = {};
  const re = /(\w+)=('([^']*)'|\S+)/g;
  let m;
  while ((m = re.exec(texto ?? '')) !== null) {
    if (m[3] !== undefined) salida[m[1]] = m[3];
    else if (m[2] === 'true' || m[2] === 'false') salida[m[1]] = m[2] === 'true';
    else if (m[2] !== '' && !Number.isNaN(Number(m[2]))) salida[m[1]] = Number(m[2]);
    else salida[m[1]] = m[2];
  }
  return salida;
}

const normalizar = (v) => String(v).replace('.000Z', 'Z');
const tabla = (obj) => (estado.registros[obj] ??= []);
const nuevoId = (obj) => `FAKE${obj.slice(0, 4).padEnd(4, 'x')}${String(++estado.contador).padStart(10, '0')}`;

function leerPath(reg, campo) {
  return campo.split('.').reduce((o, k) => (o == null ? undefined : o[k]), reg);
}

// Filtra por igualdades simples "campo = valor" del WHERE. Campos ausentes no descartan el registro.
function filtrar(obj, where) {
  const clausulas = [...(where ?? '').matchAll(/([\w.]+) = ('([^']*)'|[^\s)']+)/g)];
  // Prefijo: campo LIKE 'texto%'
  const prefijos = [...(where ?? '').matchAll(/([\w.]+) LIKE '([^']*)%'/g)];
  return tabla(obj).filter((reg) =>
    clausulas.every(([, campo, bruto, citado]) => {
      const v = leerPath(reg, campo);
      if (v === undefined) return true;
      const esperado = citado !== undefined ? citado : bruto;
      return normalizar(v) === normalizar(esperado);
    }) &&
    prefijos.every(([, campo, prefijo]) => {
      const v = leerPath(reg, campo);
      if (v === undefined) return true;
      return String(v).startsWith(prefijo);
    })
  );
}

function consultar(soql) {
  if (/FROM Organization/.test(soql)) return [{ OrganizationType: 'Developer Edition', IsSandbox: true }];
  // Solo la consulta de la guarda (el usuario de la CLI); la lista de usuarios se resuelve con los datos del estado.
  if (/^SELECT Profile\.PermissionsModifyAllData FROM User WHERE Username/.test(soql)) return [{ Profile: { PermissionsModifyAllData: true } }];
  if (/FROM RecordType/.test(soql)) return [{ Id: '012FAKEHOGAR00000' }];
  if (/FROM Pricebook2/.test(soql)) return [{ Id: '01sFAKESTANDARD0' }];
  if (/FROM CurrencyType/.test(soql)) return [{ IsoCode: 'COP', IsActive: true }, { IsoCode: 'USD', IsActive: true }];
  if (/FROM Group/.test(soql)) return [{ DeveloperName: 'Cola_Bogota' }];
  const m = soql.match(/FROM (\w+)(?: (WHERE.*))?$/);
  if (!m) return [];
  const [, obj, where] = m;
  const filas = filtrar(obj, where);
  if (/COUNT\(Id\)/.test(soql)) return [{ n: filas.length }];
  return filas.map((r) => ({ ...r }));
}

if (args[0] === 'org' && args[1] === 'display') {
  salir(0, { id: '00DFAKE0000000AAA', username: 'cli.test@example.com', instanceUrl: 'https://fake.example', connectedStatus: 'Connected' });
}

if (args[0] === 'sobject' && args[1] === 'describe') {
  salir(0, { fields: CAMPOS_CONOCIDOS.map((name) => ({ name })) });
}

if (args[0] === 'data' && args[1] === 'query') {
  salir(0, { records: consultar(valorDe('--query')) });
}

if (args[0] === 'data' && args[1] === 'create') {
  const obj = valorDe('--sobject');
  const reg = { Id: nuevoId(obj), ...parsearValores(valorDe('--values')) };
  tabla(obj).push(reg);
  guardar();
  anotar(`CREAR ${obj}`);
  salir(0, { id: reg.Id });
}

if (args[0] === 'data' && args[1] === 'update' && args[2] === 'record') {
  const obj = valorDe('--sobject');
  const id = valorDe('--record-id');
  const reg = tabla(obj).find((r) => r.Id === id);
  if (!reg) salir(1, null, `No existe ${obj} ${id}`);
  Object.assign(reg, parsearValores(valorDe('--values')));
  guardar();
  anotar(`ACTUALIZAR ${obj} ${id}`);
  salir(0, {});
}

if (args[0] === 'data' && args[1] === 'update' && args[2] === 'bulk') {
  const obj = valorDe('--sobject');
  const [cabecera, ...filas] = fs.readFileSync(valorDe('--file'), 'utf8').trim().split('\n');
  const cols = cabecera.split(',');
  for (const linea of filas) {
    const celdas = linea.split(',');
    const fila = Object.fromEntries(cols.map((c, i) => [c, celdas[i]]));
    const reg = tabla(obj).find((r) => r.Id === fila.Id);
    if (reg) for (const c of cols) if (c !== 'Id') reg[c] = fila[c] === 'false' ? false : fila[c];
  }
  guardar();
  anotar(`ACTUALIZAR-BULK ${obj} ${filas.length}`);
  salir(0, {});
}

if (args[0] === 'data' && args[1] === 'delete') {
  const obj = valorDe('--sobject');
  anotar(`BORRAR ${obj} ${args[2]}`);
  if (args[2] === 'bulk') {
    const [, ...ids] = fs.readFileSync(valorDe('--file'), 'utf8').trim().split('\n');
    estado.registros[obj] = tabla(obj).filter((r) => !ids.includes(r.Id));
    guardar();
  }
  salir(0, {});
}

salir(1, null, `Comando no simulado: ${args.join(' ')}`);
