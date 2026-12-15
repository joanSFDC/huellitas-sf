// Logger legible: consola + archivo en scripts/sdo/logs/.
// Lleva el resumen por objeto (encontrados, borrados, creados, actualizados, omitidos, bloqueados).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sello() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export class Logger {
  constructor({ script, org, ejecutar, escribirArchivo = process.env.HUELLITAS_SIN_LOG !== '1' }) {
    this.ejecutar = ejecutar;
    this.resumen = new Map();
    this.archivo = null;
    if (escribirArchivo) {
      const dir = path.join(RAIZ_SCRIPTS, 'logs');
      fs.mkdirSync(dir, { recursive: true });
      this.archivo = path.join(dir, `${script}-${org}-${sello()}.log`);
      fs.writeFileSync(this.archivo, '', 'utf8');
    }
  }

  escribir(linea) {
    console.log(linea);
    if (this.archivo) fs.appendFileSync(this.archivo, linea + '\n', 'utf8');
  }

  // Lineas normales. Si el paso escribiria algo en modo simulacion, usar simular().
  info(etiqueta, mensaje) { this.escribir(`[${etiqueta}] ${mensaje}`); }
  advertencia(mensaje) { this.escribir(`[ADVERTENCIA] ${mensaje}`); }
  error(mensaje) { this.escribir(`[ERROR] ${mensaje}`); }
  paso(n, total, objeto) { this.escribir(`\n[PASO] ${n}/${total} ${objeto}`); }

  // Accion que se haria o se hizo. En simulacion lleva el prefijo [SIMULACION].
  accion(etiqueta, mensaje) {
    const prefijo = this.ejecutar ? '' : '[SIMULACIÓN] ';
    this.escribir(`${prefijo}[${etiqueta}] ${mensaje}`);
  }

  contar(objeto, tipo, n = 1) {
    if (!this.resumen.has(objeto)) {
      this.resumen.set(objeto, { encontrados: 0, borrados: 0, creados: 0, actualizados: 0, existentes: 0, omitidos: 0, bloqueados: 0 });
    }
    this.resumen.get(objeto)[tipo] += n;
  }

  tablaResumen() {
    const filas = [...this.resumen.entries()];
    this.escribir('\n=== RESUMEN ===');
    this.escribir('Objeto | Encontrados | Borrados | Creados | Actualizados | Ya existian | Omitidos | Bloqueados');
    for (const [obj, c] of filas) {
      this.escribir(`${obj} | ${c.encontrados} | ${c.borrados} | ${c.creados} | ${c.actualizados} | ${c.existentes} | ${c.omitidos} | ${c.bloqueados}`);
    }
    if (!this.ejecutar) this.escribir('\nNo se escribio nada en la org (modo simulacion). Para ejecutar, agregar --ejecutar.');
    if (this.archivo) this.escribir(`Log guardado en: ${this.archivo}`);
  }
}

export function muestra(nombres, max = 5) {
  const lista = nombres.slice(0, max).map((n) => `'${n}'`).join(', ');
  return nombres.length > max ? `${lista} y ${nombres.length - max} mas` : lista;
}
