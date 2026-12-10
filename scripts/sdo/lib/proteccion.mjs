// Construccion de filtros SOQL de "NO protegido" a partir de config/proteccion.json.
// Un registro es plantilla SDO (borrable) si NO cumple ninguna condicion de proteccion.
import { cargarConfig } from './guardas.mjs';

export const CFG = cargarConfig('proteccion.json');

// Antepone un prefijo de relacion a cada condicion (ej. 'Product2.') si hace falta.
export function condicionesProtegido(objeto, prefijo = '') {
  return (CFG.protegido[objeto] ?? []).map((c) => (prefijo ? `${prefijo}${c}` : c));
}

// Filtro SOQL que deja pasar solo registros no protegidos.
// extra: condiciones adicionales (array de strings) que se unen con AND.
export function filtroNoProtegido(objeto, { prefijo = '', extra = [], creadoAntesDe = null } = {}) {
  const condiciones = [...extra];
  const protegidas = condicionesProtegido(objeto, prefijo);
  if (protegidas.length > 0) condiciones.push(`NOT (${protegidas.join(' OR ')})`);
  if (creadoAntesDe) condiciones.push(`CreatedDate < ${creadoAntesDe}T00:00:00Z`);
  return condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
}

export function esquemaMarca() {
  return CFG.marcaSemilla;
}
