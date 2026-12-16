// Borrado en bloque con verificacion. Nunca lanza excepcion por un bloqueo: lo registra y sigue.
import * as sf from './sf.mjs';
import { muestra } from './log.mjs';

const LOTE = 2000;
const MAX_REINTENTOS_INDIVIDUALES = 25;

// ids: array de Id. nombres: Map Id -> nombre legible.
export async function borrarObjeto({ org, sobject, ids, nombres = new Map(), log, etiqueta = sobject }) {
  if (ids.length === 0) {
    log.info('SIN-DATOS', `${etiqueta}: no hay registros que cumplan el criterio, se omite el paso.`);
    return { borrados: 0, bloqueados: 0 };
  }
  log.contar(etiqueta, 'encontrados', ids.length);

  if (!log.ejecutar) {
    const nombresMuestra = ids.map((id) => nombres.get(id) ?? id);
    log.accion('BORRAR-LOTE', `${etiqueta} ${ids.length} registros: ${muestra(nombresMuestra)}`);
    log.contar(etiqueta, 'borrados', ids.length);
    return { borrados: ids.length, bloqueados: 0 };
  }

  for (let i = 0; i < ids.length; i += LOTE) {
    const lote = ids.slice(i, i + LOTE);
    log.accion('BORRAR-LOTE', `${etiqueta} ${lote.length} registros (lote ${Math.floor(i / LOTE) + 1})`);
    const r = await sf.borrarBulk(org, sobject, lote);
    if (!r.ok) log.advertencia(`${etiqueta}: el lote devolvio error (${r.message}). Se verifica registro por registro.`);
  }

  const siguen = await idsQueSiguenExistiendo(org, sobject, ids);
  const borrados = ids.filter((id) => !siguen.includes(id));
  for (const id of borrados) log.accion('BORRAR', `${etiqueta} '${nombres.get(id) ?? id}' (${id})`);
  log.contar(etiqueta, 'borrados', borrados.length);

  if (siguen.length === 0) return { borrados: borrados.length, bloqueados: 0 };

  // Reintento individual para capturar el mensaje exacto de Salesforce.
  const agrupados = new Map();
  let borradosIndividual = 0;
  let sinReintento = 0;
  for (let k = 0; k < siguen.length; k++) {
    const id = siguen[k];
    const nombre = nombres.get(id) ?? id;
    if (k >= MAX_REINTENTOS_INDIVIDUALES) {
      sinReintento++;
      continue;
    }
    const r = await sf.borrarRegistro(org, sobject, id);
    if (r.ok) {
      log.accion('BORRAR', `${etiqueta} '${nombre}' (${id})`);
      borradosIndividual++;
    } else {
      const motivo = traducirMensaje(r.message);
      const lista = agrupados.get(motivo) ?? [];
      lista.push(nombre);
      agrupados.set(motivo, lista);
    }
  }
  let bloqueados = 0;
  for (const [motivo, lista] of agrupados) {
    bloqueados += lista.length;
    log.info('BLOQUEADO', `${etiqueta} (${lista.length}): ${motivo}. Ejemplos: ${muestra(lista, 3)}`);
  }
  if (sinReintento > 0) {
    bloqueados += sinReintento;
    log.info('BLOQUEADO', `${etiqueta} (${sinReintento}): no se reintentaron individualmente (limite de ${MAX_REINTENTOS_INDIVIDUALES}). Revisar en la org.`);
  }
  log.contar(etiqueta, 'borrados', borradosIndividual);
  log.contar(etiqueta, 'bloqueados', bloqueados);
  return { borrados: borrados.length + borradosIndividual, bloqueados };
}

export async function idsQueSiguenExistiendo(org, sobject, ids) {
  const existentes = [];
  for (let i = 0; i < ids.length; i += 200) {
    const trozo = ids.slice(i, i + 200).map((id) => `'${id}'`).join(',');
    const r = await sf.query(org, `SELECT Id FROM ${sobject} WHERE Id IN (${trozo})`);
    if (r.ok) existentes.push(...r.records.map((x) => x.Id));
  }
  return existentes;
}

// Traduce los mensajes mas comunes de Salesforce a una causa legible.
export function traducirMensaje(msg = '') {
  const m = String(msg);
  if (/DELETE_FAILED|cannot delete|no se puede eliminar|referenced|DEPENDENCY/i.test(m)) {
    return 'hay registros hijos o referencias que lo impiden (ver el mensaje tecnico)';
  }
  if (/Activated|activad/i.test(m)) return 'la orden o contrato sigue activado';
  if (/INSUFFICIENT_ACCESS|permission/i.test(m)) return 'permisos insuficientes';
  return m.split('\n')[0].slice(0, 220);
}
