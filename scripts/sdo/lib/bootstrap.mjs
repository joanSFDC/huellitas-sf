// Arranque comun de los tres scripts: argumentos, log, guardas de org y modo.
import { parsearArgumentos, TEXTO_AYUDA } from './cli.mjs';
import { Logger } from './log.mjs';
import { verificarOrg, anunciarModo } from './guardas.mjs';
import { CFG } from './proteccion.mjs';

// Devuelve { opciones, log, info } o null si el script debe terminar (ayuda o error).
export async function iniciar(nombreScript) {
  const opciones = parsearArgumentos(process.argv.slice(2));
  if (opciones.ayuda) {
    console.log(TEXTO_AYUDA);
    return null;
  }
  if (opciones.errores.length > 0) {
    console.error(opciones.errores.map((e) => `[ERROR] ${e}`).join('\n'));
    console.error('\n' + TEXTO_AYUDA);
    process.exitCode = 1;
    return null;
  }

  const log = new Logger({ script: nombreScript, org: opciones.org, ejecutar: opciones.ejecutar });
  log.info('INICIO', `${nombreScript} · ${new Date().toISOString()}`);
  anunciarModo(log, opciones.ejecutar);

  const guarda = await verificarOrg(opciones.org, log, CFG);
  if (!guarda.ok) {
    log.error(`Guarda de org fallida: ${guarda.motivo}. No se escribio nada.`);
    process.exitCode = 1;
    return null;
  }
  return { opciones, log, info: guarda.info };
}

// Envuelve el paso para que un error inesperado no deje un log sin cerrar.
export async function ejecutarPrincipal(fn) {
  try {
    await fn();
  } catch (e) {
    console.error(`[ERROR] ${e?.stack || e}`);
    process.exitCode = 1;
  }
}

export function pasoActivo(opciones, nombre) {
  return !opciones.solo || opciones.solo.includes(nombre);
}
