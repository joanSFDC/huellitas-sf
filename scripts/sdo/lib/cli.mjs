// Parseo de argumentos comunes a los tres scripts.
const BANDERAS_BOOLEANAS = new Set(['--ejecutar', '--omitir-usuarios', '--conservar-umbral', '--incluir-sedes', '--incluir-propositos', '--ayuda']);
const BANDERAS_CON_VALOR = new Set(['--org', '--solo', '--excluir-usuarios', '--creado-antes-de']);

export function parsearArgumentos(argv) {
  const opciones = {
    org: null,
    ejecutar: false,
    solo: null,
    omitirUsuarios: false,
    excluirUsuarios: [],
    creadoAntesDe: null,
    conservarUmbral: false,
    incluirSedes: false,
    incluirPropositos: false,
    ayuda: false,
    errores: []
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (BANDERAS_BOOLEANAS.has(a)) {
      switch (a) {
        case '--ejecutar': opciones.ejecutar = true; break;
        case '--omitir-usuarios': opciones.omitirUsuarios = true; break;
        case '--conservar-umbral': opciones.conservarUmbral = true; break;
        case '--incluir-sedes': opciones.incluirSedes = true; break;
        case '--incluir-propositos': opciones.incluirPropositos = true; break;
        case '--ayuda': opciones.ayuda = true; break;
      }
      continue;
    }
    if (BANDERAS_CON_VALOR.has(a)) {
      const valor = argv[i + 1];
      if (valor === undefined || valor.startsWith('--')) {
        opciones.errores.push(`${a} requiere un valor.`);
        continue;
      }
      i++;
      if (a === '--org') opciones.org = valor;
      if (a === '--solo') opciones.solo = valor.split(',').map((s) => s.trim()).filter(Boolean);
      if (a === '--excluir-usuarios') opciones.excluirUsuarios = valor.split(',').map((s) => s.trim()).filter(Boolean);
      if (a === '--creado-antes-de') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) opciones.errores.push('--creado-antes-de debe ser AAAA-MM-DD.');
        else opciones.creadoAntesDe = valor;
      }
      continue;
    }
    opciones.errores.push(`Argumento desconocido: ${a}`);
  }

  if (!opciones.ayuda && !opciones.org) opciones.errores.push('Falta --org <alias>. Nunca se usa el target-org por defecto.');
  return opciones;
}

export const TEXTO_AYUDA = `Uso: node scripts/sdo/<script>.mjs --org <alias> [opciones]

  --org <alias>                 Alias de la SDO (obligatorio).
  --ejecutar                    Escribe en la org. Sin esta bandera solo simula.
  --solo <Paso,Paso>            Ejecuta solo esos pasos (nombres del log).
  --omitir-usuarios             No desactiva ningun usuario.
  --excluir-usuarios <a,b>      Usernames que nunca se tocan.
  --creado-antes-de AAAA-MM-DD  Limita la limpieza a registros creados antes de esa fecha.
  --conservar-umbral            (limpiar-semilla) No borra Umbral_Nivel__c.
  --incluir-sedes               (limpiar-semilla) Tambien borra las sedes de la semilla.
  --incluir-propositos          (limpiar-semilla) Tambien borra DataUsePurpose.
  --ayuda                       Muestra esta ayuda.
`;
