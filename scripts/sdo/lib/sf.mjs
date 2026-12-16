// Wrapper de Salesforce CLI. Solo usa comandos de lectura y de datos
// (query, create record, update record/bulk, delete record/bulk, describe, org display).
// Nunca llama a deploy, Apex anonimo ni a git.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const esWindows = process.platform === 'win32';

// Ejecutor real. Los tests lo reemplazan con setEjecutor().
async function ejecutorReal(args) {
  return new Promise((resolve) => {
    execFile(
      esWindows ? 'sf.cmd' : 'sf',
      [...args, '--json'],
      {
        maxBuffer: 200 * 1024 * 1024,
        env: { ...process.env, SF_DISABLE_LOG_FILE: 'true', SF_DISABLE_TELEMETRY: 'true' },
        shell: esWindows
      },
      (error, stdout) => {
        let json = null;
        try {
          json = JSON.parse(stdout);
        } catch {
          json = null;
        }
        if (json) {
          resolve({
            status: json.status ?? (error ? 1 : 0),
            result: json.result,
            message: json.message ?? ''
          });
          return;
        }
        resolve({ status: 1, result: null, message: error ? error.message : 'Salida no valida de sf' });
      }
    );
  });
}

let ejecutor = ejecutorReal;

export function setEjecutor(fn) {
  ejecutor = fn;
}

async function llamar(args) {
  return ejecutor(args);
}

function escaparSoql(texto) {
  return String(texto).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export { escaparSoql };

// Devuelve { ok, records, message }. Nunca lanza.
export async function query(org, soql, { tooling = false } = {}) {
  const args = ['data', 'query', '--query', soql, '--target-org', org];
  if (tooling) args.push('--use-tooling-api');
  const r = await llamar(args);
  if (r.status !== 0) return { ok: false, records: [], message: r.message };
  return { ok: true, records: r.result?.records ?? [], message: '' };
}

export async function orgDisplay(org) {
  const r = await llamar(['org', 'display', '--target-org', org]);
  if (r.status !== 0) return { ok: false, message: r.message };
  return { ok: true, info: r.result };
}

export async function describe(org, sobject) {
  const r = await llamar(['sobject', 'describe', '--sobject', sobject, '--target-org', org]);
  if (r.status !== 0) return { ok: false, campos: [], message: r.message };
  return { ok: true, campos: (r.result?.fields ?? []).map((f) => f.name) };
}

// Valores a texto para --values: strings entre comillas simples; numeros y booleanos sin comillas.
export function valoresATexto(valores) {
  return Object.entries(valores)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => {
      if (typeof v === 'number' || typeof v === 'boolean') return `${k}=${v}`;
      const s = String(v);
      if (s.includes("'")) throw new Error(`El valor de ${k} tiene comilla simple; no se puede enviar: ${s}`);
      return `${k}='${s}'`;
    })
    .join(' ');
}

// Campos personalizados que existen en la org (Tooling API, no depende de la seguridad a nivel de campo).
// Devuelve un Set con nombres tipo "Ciudad__c", o null si no se pudo consultar.
// Sirve para distinguir "el campo no existe" de "existe pero el usuario de la CLI no lo ve (FLS)".
export async function camposPersonalizados(org, objeto) {
  // Objetos personalizados: CustomField se filtra por el Id del objeto. Objetos estandar (Asset...): por su nombre.
  let entidad = objeto;
  if (objeto.endsWith('__c')) {
    const nombre = objeto.slice(0, -3);
    const obj = await query(org, `SELECT Id FROM CustomObject WHERE DeveloperName = '${escaparSoql(nombre)}'`, { tooling: true });
    if (!obj.ok || obj.records.length === 0) return null;
    entidad = obj.records[0].Id;
  }
  const campos = await query(org, `SELECT DeveloperName FROM CustomField WHERE TableEnumOrId = '${escaparSoql(entidad)}'`, { tooling: true });
  if (!campos.ok) return null;
  return new Set(campos.records.map((c) => `${c.DeveloperName}__c`));
}

export async function crear(org, sobject, valores) {
  const r = await llamar([
    'data', 'create', 'record', '--sobject', sobject, '--values', valoresATexto(valores), '--target-org', org
  ]);
  if (r.status !== 0) return { ok: false, id: null, message: r.message };
  return { ok: true, id: r.result?.id ?? null, message: '' };
}

export async function actualizarRegistro(org, sobject, id, valores) {
  const r = await llamar([
    'data', 'update', 'record', '--sobject', sobject, '--record-id', id,
    '--values', valoresATexto(valores), '--target-org', org
  ]);
  if (r.status !== 0) return { ok: false, message: r.message };
  return { ok: true, message: '' };
}

function escribirCsvTemporal(nombre, filas) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'huellitas-'));
  const archivo = path.join(dir, `${nombre}.csv`);
  fs.writeFileSync(archivo, filas.join('\n') + '\n', 'utf8');
  return { archivo, dir };
}

function limpiarTemporal(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

// filas: array de objetos; todas deben tener las mismas claves.
export async function actualizarBulk(org, sobject, filas) {
  if (filas.length === 0) return { ok: true, message: '' };
  const cols = Object.keys(filas[0]);
  const lineas = [cols.join(','), ...filas.map((f) => cols.map((c) => csvCelda(f[c])).join(','))];
  const { archivo, dir } = escribirCsvTemporal(`update-${sobject}`, lineas);
  try {
    const r = await llamar([
      'data', 'update', 'bulk', '--sobject', sobject, '--file', archivo, '--wait', '10', '--target-org', org
    ]);
    return r.status === 0 ? { ok: true, message: '' } : { ok: false, message: r.message };
  } finally {
    limpiarTemporal(dir);
  }
}

export async function borrarBulk(org, sobject, ids) {
  if (ids.length === 0) return { ok: true, message: '' };
  const { archivo, dir } = escribirCsvTemporal(`delete-${sobject}`, ['Id', ...ids]);
  try {
    const r = await llamar([
      'data', 'delete', 'bulk', '--sobject', sobject, '--file', archivo, '--wait', '10', '--target-org', org
    ]);
    return r.status === 0 ? { ok: true, message: '' } : { ok: false, message: r.message };
  } finally {
    limpiarTemporal(dir);
  }
}

export async function borrarRegistro(org, sobject, id) {
  const r = await llamar(['data', 'delete', 'record', '--sobject', sobject, '--record-id', id, '--target-org', org]);
  if (r.status !== 0) return { ok: false, message: r.message };
  return { ok: true, message: '' };
}

function csvCelda(v) {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export { csvCelda };
