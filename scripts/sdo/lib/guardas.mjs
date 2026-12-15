// Guardas que se ejecutan antes de cualquier paso. Si una falla, el script aborta sin escribir nada.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sf from './sf.mjs';

const DIR_CONFIG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'config');

export function cargarConfig(nombre) {
  return JSON.parse(fs.readFileSync(path.join(DIR_CONFIG, nombre), 'utf8'));
}

// Devuelve { ok, motivo, info }. No escribe nada.
export async function verificarOrg(org, log, cfgProteccion) {
  const display = await sf.orgDisplay(org);
  if (!display.ok) return { ok: false, motivo: `No se pudo conectar con el alias "${org}": ${display.message}` };
  const info = display.info;
  if (info.connectedStatus && info.connectedStatus !== 'Connected') {
    return { ok: false, motivo: `La org "${org}" no esta conectada (${info.connectedStatus}).` };
  }
  log.info('ORG', `alias ${org} · usuario ${info.username} · orgId ${info.id} · ${info.instanceUrl}`);

  const tipo = await sf.query(org, 'SELECT OrganizationType, IsSandbox FROM Organization');
  if (!tipo.ok) return { ok: false, motivo: `No se pudo leer Organization: ${tipo.message}` };
  const { OrganizationType: tipoOrg, IsSandbox } = tipo.records[0] ?? {};
  log.info('ORG', `tipo ${tipoOrg} · sandbox ${IsSandbox}`);
  if (!cfgProteccion.tiposDeOrgPermitidos.includes(tipoOrg)) {
    return { ok: false, motivo: `Tipo de org "${tipoOrg}" no esta permitido (${cfgProteccion.tiposDeOrgPermitidos.join(', ')}).` };
  }

  const usuario = String(info.username).replace(/'/g, "\\'");
  const permiso = await sf.query(org, `SELECT Profile.PermissionsModifyAllData FROM User WHERE Username = '${usuario}'`);
  if (!permiso.ok || permiso.records.length === 0) {
    return { ok: false, motivo: 'No se pudo verificar el permiso Modify All Data del usuario de la CLI.' };
  }
  if (permiso.records[0].Profile?.PermissionsModifyAllData !== true) {
    return { ok: false, motivo: 'El usuario de la CLI necesita Modify All Data para ejecutar estos scripts.' };
  }

  return { ok: true, motivo: '', info };
}

export function anunciarModo(log, ejecutar) {
  log.info('MODO', ejecutar ? 'EJECUCIÓN: se escribira en la org.' : 'SIMULACIÓN: no se escribe nada en la org.');
}
