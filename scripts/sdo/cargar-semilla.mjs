#!/usr/bin/env node
// Carga la semilla CRM de F4 (3 hogares, planes, catalogo, umbral, consentimientos) en una SDO.
// Idempotente: cada registro se busca por su clave natural; si ya existe, no se inserta.
// Por defecto SIMULA. Para escribir: --ejecutar.
import path from 'node:path';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as sf from './lib/sf.mjs';
import { ejecutarPrincipal, iniciar, pasoActivo } from './lib/bootstrap.mjs';
import { leerCsv } from './lib/csv.mjs';
import { traducirMensaje } from './lib/borrado.mjs';
import { cargarConfig } from './lib/guardas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEMILLA = cargarConfig('../datos/semilla.json');
const MARCA = SEMILLA.marca;
const SIM = (objeto, n) => `SIM-${objeto}-${n}`;
const esSimulado = (id) => typeof id === 'string' && id.startsWith('SIM-');
// Contactos de un hogar: el titular (clave del hogar) y los adicionales (p. ej. la pareja que comparte hogar).
const contactosDe = (h) => [{ clave: h.clave, ...h.contacto }, ...(h.contactosAdicionales ?? [])];
// Citas atendidas de un hogar. Acepta `citasAtendidas` (lista) y `citaAtendida` (una sola, forma previa).
const citasDe = (h) => [...(h.citasAtendidas ?? []), ...(h.citaAtendida ? [h.citaAtendida] : [])];
const claveMascota = (hogarClave, nombre) => `${hogarClave}/${nombre}`;
const { escaparSoql } = sf;

const REQUISITOS = {
  Sede__c: ['Codigo__c', 'Ciudad__c', 'Cola__c', 'Urgencias_24h__c', 'Capacidad_Simultanea__c', 'Dias_Abiertos__c', 'Hora_Apertura__c', 'Hora_Cierre__c', 'Direccion__c', 'Telefono__c', 'IsActive__c'],
  Mascota__c: ['Especie__c', 'Estado__c', 'Hogar__c', 'Titular__c', 'Fecha_Nacimiento__c'],
  Cita__c: ['Mascota__c', 'Sede__c', 'Inicio__c', 'Fin__c', 'Valor_Cobrado__c', 'Estado__c', 'Tipo__c', 'Notas__c', 'Contacto__c'],
  Umbral_Nivel__c: ['Clave__c', 'Plata_Desde__c', 'Oro_Desde__c', 'Descuento_Bronce__c', 'Descuento_Plata__c', 'Descuento_Oro__c'],
  Contact: ['Puntos_Muestra__c', 'IndividualId', 'MobilePhone', 'OtherPhone', 'Description'],
  Asset: ['Valor_Mensual__c', 'Mascota__c', 'Status', 'Description', 'PurchaseDate', 'UsageEndDate'],
  Product2: ['Puntos_Canje__c', 'ProductCode', 'Family', 'Description'],
  Account: ['Description', 'RecordTypeId', 'BillingCity']
};

// Comprueba metadata antes de escribir. Devuelve { ok, faltantes, privacidad }.
async function prechequeo(org, log) {
  const faltantes = [];
  const sinAcceso = [];
  for (const [objeto, campos] of Object.entries(REQUISITOS)) {
    const d = await sf.describe(org, objeto);
    if (!d.ok) { faltantes.push(`${objeto} (objeto no existe o no es visible: ${d.message})`); continue; }
    // Si el campo existe en la org pero el usuario de la CLI no lo ve (FLS), las escrituras fallarian.
    const existentes = await sf.camposPersonalizados(org, objeto);
    for (const c of campos) {
      if (d.campos.includes(c)) continue;
      if (existentes?.has(c)) sinAcceso.push(`${objeto}.${c}`);
      else faltantes.push(`${objeto}.${c}`);
    }
  }
  if (sinAcceso.length > 0) {
    log.error(`Campos que existen en la org pero el usuario de la CLI no puede ver ni escribir (seguridad a nivel de campo): ${sinAcceso.join(', ')}. Asignar al usuario de la CLI el permission set que los conceda (p. ej. Asesor_planes / Asesor_convenios), o dar acceso de campo al perfil.`);
    faltantes.push(...sinAcceso.map((s) => `${s} (sin acceso)`));
  }
  const privacidad = (await sf.describe(org, 'DataUsePurpose')).ok && (await sf.describe(org, 'ContactPointTypeConsent')).ok;
  const rt = await sf.query(org, `SELECT Id FROM RecordType WHERE SobjectType = 'Account' AND DeveloperName = 'Hogar' AND IsActive = true`);
  if (!rt.ok || rt.records.length === 0) faltantes.push('RecordType Account.Hogar activo');
  // Multimoneda: la moneda vive en PricebookEntry, Asset y Cita__c (Product2 no la tiene).
  const pbe = await sf.describe(org, 'PricebookEntry');
  const multimoneda = pbe.ok && pbe.campos.includes('CurrencyIsoCode');
  if (multimoneda) {
    const monedas = await sf.query(org, 'SELECT IsoCode FROM CurrencyType WHERE IsActive = true');
    const activas = monedas.ok ? monedas.records.map((m) => m.IsoCode) : [];
    if (!activas.includes(SEMILLA.moneda)) {
      log.error(`La moneda ${SEMILLA.moneda} no esta activa en la org (activas: ${activas.join(', ')}).`);
      return { ok: false, privacidad, multimoneda };
    }
  }

  if (faltantes.length > 0) {
    const soloAcceso = faltantes.every((f) => f.endsWith('(sin acceso)') || f.startsWith('Asset.') && f.endsWith('(sin acceso)'));
    const accion = soloAcceso
      ? 'Asignar al usuario de la CLI los permission sets con acceso a estos campos, y volver a ejecutar.'
      : 'Desplegar main antes de cargar la semilla.';
    log.error(`Faltan campos u objetos en la org: ${faltantes.join(', ')}. ${accion}`);
    return { ok: false, privacidad };
  }
  log.info('PRECHEQUEO', 'Metadata de la semilla presente en la org.');
  if (!privacidad) log.info('OMITIR', 'Privacidad (DataUsePurpose / ContactPointTypeConsent) no disponible: se omiten los consentimientos.');

  const colas = await sf.query(org, `SELECT DeveloperName FROM Group WHERE Type = 'Queue' AND DeveloperName = 'Cola_Bogota'`);
  if (colas.ok && colas.records.length === 0) {
    log.advertencia('No existe Cola_Bogota: parece que las colas de force-app no estan desplegadas.');
  }
  return { ok: true, privacidad, multimoneda, rtHogarId: rt.records[0]?.Id };
}

function avisoGit(log) {
  return new Promise((resolve) => {
    execFile('git', ['-C', RAIZ, 'rev-list', '--count', 'HEAD..origin/main'], (err, out) => {
      if (err) log.advertencia('No se pudo comparar el repo local con origin/main. Revisa que `main` este actualizado antes de la semilla.');
      else if (Number(out.trim()) > 0) log.advertencia(`El repo local esta ${out.trim()} commit(s) atras de origin/main. Actualiza main antes de cargar la semilla.`);
      resolve();
    });
  });
}

async function principal() {
  const arranque = await iniciar('cargar-semilla');
  if (!arranque) return;
  const { opciones, log, info } = arranque;
  const org = opciones.org;
  const ejecutar = log.ejecutar;
  let simN = 0;

  await avisoGit(log);
  const pre = await prechequeo(org, log);
  if (!pre.ok) { process.exitCode = 1; return; }

  if (SEMILLA.umbral.nota) log.advertencia(`Umbral_Nivel__c con valores supuestos (${SEMILLA.umbral.nota}).`);

  // Campo de moneda solo si la org es multimoneda y el objeto lo tiene.
  const monedaDe = (objeto) => (pre.multimoneda && ['PricebookEntry', 'Asset', 'Cita__c'].includes(objeto) ? { CurrencyIsoCode: SEMILLA.moneda } : {});

  // Crea o reutiliza un registro. Devuelve Id, SIM-... (simulado) o null (fallo).
  async function asegurar({ objeto, buscar, valores, nombre, dependencias = [], nota }) {
    if (dependencias.some((d) => d === null || d === undefined)) {
      log.info('OMITIR', `${objeto} '${nombre}': falta un registro del que depende.`);
      log.contar(objeto, 'omitidos');
      return null;
    }
    if (buscar && !dependencias.some(esSimulado)) {
      const r = await sf.query(org, buscar);
      if (!r.ok) {
        log.info('BLOQUEADO', `${objeto} '${nombre}': la busqueda fallo (${r.message}).`);
        log.contar(objeto, 'bloqueados');
        return null;
      }
      if (r.records.length > 0) {
        const id = r.records[0].Id;
        log.info('EXISTE', `${objeto} '${nombre}' (${id}): ya existe, no se inserta${nota ? ` (${nota})` : ''}`);
        log.contar(objeto, 'existentes');
        return id;
      }
    }
    if (!ejecutar) {
      const sim = SIM(objeto, ++simN);
      log.accion('CREAR', `${objeto} '${nombre}' -> ${sim}`);
      log.contar(objeto, 'creados');
      return sim;
    }
    const c = await sf.crear(org, objeto, valores);
    if (!c.ok) {
      log.info('BLOQUEADO', `${objeto} '${nombre}': ${traducirMensaje(c.message)}`);
      log.contar(objeto, 'bloqueados');
      return null;
    }
    log.info('CREAR', `${objeto} '${nombre}' -> ${c.id}`);
    log.contar(objeto, 'creados');
    return c.id;
  }

  const ids = { sedes: {}, productos: {}, cuentas: {}, contactos: {}, mascotas: {}, individuos: {}, purposes: {} };
  const total = 14;
  let n = 0;
  const paso = async (nombre, fn) => {
    n++;
    if (!pasoActivo(opciones, nombre)) return;
    log.paso(n, total, nombre);
    await fn();
  };

  await paso('Sedes', async () => {
    const csv = leerCsv(fs.readFileSync(path.join(RAIZ, 'docs/runbook/datos/RB-base-03-sedes.csv'), 'utf8'));
    for (const s of csv) {
      ids.sedes[s.Codigo__c] = await asegurar({
        objeto: 'Sede__c',
        buscar: `SELECT Id FROM Sede__c WHERE Codigo__c = '${escaparSoql(s.Codigo__c)}'`,
        nombre: s.Name,
        valores: {
          Name: s.Name, Codigo__c: s.Codigo__c, Ciudad__c: s.Ciudad__c, Direccion__c: s.Direccion__c,
          Telefono__c: s.Telefono__c, Hora_Apertura__c: s.Hora_Apertura__c, Hora_Cierre__c: s.Hora_Cierre__c,
          Dias_Abiertos__c: s.Dias_Abiertos__c, Capacidad_Simultanea__c: Number(s.Capacidad_Simultanea__c),
          Urgencias_24h__c: s.Urgencias_24h__c === 'true', Cola__c: s.Cola__c, IsActive__c: s.IsActive__c === 'true'
        }
      });
    }
  });

  const todosLosProductos = [
    ...SEMILLA.catalogoTienda.map((p) => ({ codigo: p.sku, nombre: p.nombre, familia: 'Tienda', precio: p.precio, desc: `${MARCA} · ${p.categoria}` })),
    ...SEMILLA.planes.map((p) => ({ codigo: p.codigo, nombre: p.nombre, familia: 'Plan', precio: p.precio, desc: MARCA })),
    { codigo: SEMILLA.bultoCanje.codigo, nombre: SEMILLA.bultoCanje.nombre, familia: 'Tienda', precio: SEMILLA.bultoCanje.precio, desc: MARCA, puntos: SEMILLA.bultoCanje.puntosCanje }
  ];

  // Producto de catalogo. Si el SKU esta en reutilizarExistente (manifiesto), se reutiliza el de la org
  // sin marca y sin modificarlo; cualquier otro SKU exige la marca de la semilla.
  async function asegurarProducto(p, extra = {}) {
    const reutiliza = (SEMILLA.reutilizarExistente ?? []).includes(p.codigo);
    const filtroMarca = `AND Description LIKE '${escaparSoql(MARCA)}%'`;
    return asegurar({
      objeto: 'Product2', nombre: p.nombre,
      buscar: `SELECT Id FROM Product2 WHERE ProductCode = '${escaparSoql(p.codigo)}' ${reutiliza ? '' : filtroMarca}`,
      nota: reutiliza ? 'reutilizado: producto ya existente, no se modifica' : undefined,
      valores: { Name: p.nombre, ProductCode: p.codigo, Family: p.familia, IsActive: true, Description: p.desc, ...extra }
    });
  }

  await paso('Catalogo', async () => {
    for (const p of todosLosProductos.slice(0, SEMILLA.catalogoTienda.length)) {
      ids.productos[p.codigo] = await asegurarProducto(p);
    }
  });

  await paso('Planes', async () => {
    for (const p of todosLosProductos.slice(SEMILLA.catalogoTienda.length, SEMILLA.catalogoTienda.length + SEMILLA.planes.length)) {
      ids.productos[p.codigo] = await asegurarProducto(p);
    }
  });

  await paso('Bulto', async () => {
    const p = todosLosProductos[todosLosProductos.length - 1];
    ids.productos[p.codigo] = await asegurarProducto(p, { Puntos_Canje__c: p.puntos });
  });

  await paso('Precios', async () => {
    // Lectura: incluso en simulacion se necesita el catalogo estandar real para buscar entradas.
    const r = await sf.query(org, 'SELECT Id FROM Pricebook2 WHERE IsStandard = true');
    const std = r.records[0]?.Id ?? null;
    if (!std) { log.error('No se encontro el catalogo de precios estandar.'); return; }
    for (const p of todosLosProductos) {
      const pid = ids.productos[p.codigo];
      const filtroMoneda = pre.multimoneda ? ` AND CurrencyIsoCode = '${SEMILLA.moneda}'` : '';
      await asegurar({
        objeto: 'PricebookEntry', nombre: `${p.nombre} @ ${p.precio}`,
        buscar: pid && !esSimulado(pid)
          ? `SELECT Id FROM PricebookEntry WHERE Pricebook2Id = '${std}' AND Product2Id = '${pid}'${filtroMoneda}`
          : null,
        dependencias: [pid],
        valores: { Pricebook2Id: std, Product2Id: pid, UnitPrice: p.precio, IsActive: true, ...monedaDe('PricebookEntry') }
      });
    }
  });

  await paso('Umbral', async () => {
    const u = SEMILLA.umbral;
    ids.umbral = await asegurar({
      objeto: 'Umbral_Nivel__c', nombre: u.clave,
      buscar: `SELECT Id FROM Umbral_Nivel__c WHERE Clave__c = '${escaparSoql(u.clave)}'`,
      valores: {
        Name: u.clave, Clave__c: u.clave, Plata_Desde__c: u.plataDesde, Oro_Desde__c: u.oroDesde,
        Descuento_Bronce__c: u.descuentoBronce, Descuento_Plata__c: u.descuentoPlata, Descuento_Oro__c: u.descuentoOro
      }
    });
  });

  await paso('Hogares', async () => {
    for (const h of SEMILLA.hogares) {
      ids.cuentas[h.clave] = await asegurar({
        objeto: 'Account', nombre: h.cuenta,
        buscar: `SELECT Id FROM Account WHERE Name = '${escaparSoql(h.cuenta)}' AND RecordTypeId = '${pre.rtHogarId}'`,
        dependencias: [pre.rtHogarId],
        valores: { Name: h.cuenta, RecordTypeId: pre.rtHogarId, Description: MARCA, BillingCity: h.ciudad }
      });
    }
  });

  await paso('Contactos', async () => {
    for (const h of SEMILLA.hogares) {
      const cuenta = ids.cuentas[h.clave];
      for (const c of contactosDe(h)) {
        ids.contactos[c.clave] = await asegurar({
          objeto: 'Contact', nombre: `${c.nombre} ${c.apellido}`,
          buscar: cuenta && !esSimulado(cuenta) ? `SELECT Id FROM Contact WHERE AccountId = '${cuenta}' AND FirstName = '${escaparSoql(c.nombre)}' AND LastName = '${escaparSoql(c.apellido)}'` : null,
          dependencias: [cuenta],
          valores: {
            AccountId: cuenta, FirstName: c.nombre, LastName: c.apellido, MobilePhone: c.celular, Email: c.correo,
            // Segundo telefono (p. ej. el anterior de quien cambio de numero): va en OtherPhone.
            ...(c.celularAlterno ? { OtherPhone: c.celularAlterno } : {}),
            Description: MARCA, MailingCity: h.ciudad, ...(c.puntosMuestra !== undefined ? { Puntos_Muestra__c: c.puntosMuestra } : {})
          }
        });
      }
    }
  });

  await paso('Mascotas', async () => {
    for (const h of SEMILLA.hogares) {
      for (const m of h.mascotas) {
        const titular = ids.contactos[h.clave];
        const cuenta = ids.cuentas[h.clave];
        ids.mascotas[claveMascota(h.clave, m.nombre)] = await asegurar({
          objeto: 'Mascota__c', nombre: m.nombre,
          buscar: cuenta && !esSimulado(cuenta) ? `SELECT Id FROM Mascota__c WHERE Name = '${escaparSoql(m.nombre)}' AND Hogar__c = '${cuenta}'` : null,
          dependencias: [cuenta, titular],
          valores: {
            Name: m.nombre, Hogar__c: cuenta, Titular__c: titular, Especie__c: m.especie, Estado__c: 'Activa',
            Fecha_Nacimiento__c: m.fechaNacimiento ?? undefined
          }
        });
      }
    }
  });

  await paso('Individuos', async () => {
    for (const h of SEMILLA.hogares) {
      for (const c of contactosDe(h)) {
        const contacto = ids.contactos[c.clave];
        // El Individual de la semilla se reconoce por el contacto de la semilla (IndividualId), no por nombre:
        // buscar por nombre podria reutilizar personas ajenas a la semilla con el mismo nombre.
        let ya = null;
        if (contacto && !esSimulado(contacto)) {
          const actual = await sf.query(org, `SELECT IndividualId FROM Contact WHERE Id = '${contacto}'`);
          ya = actual.records[0]?.IndividualId ?? null;
        }
        let ind;
        if (ya) {
          log.info('EXISTE', `Individual '${c.nombre} ${c.apellido}' (${ya}): ya vinculado al contacto de la semilla`);
          log.contar('Individual', 'existentes');
          ind = ya;
        } else {
          ind = await asegurar({
            objeto: 'Individual', nombre: `${c.nombre} ${c.apellido}`,
            buscar: null,
            dependencias: [contacto],
            valores: { FirstName: c.nombre, LastName: c.apellido }
          });
        }
        ids.individuos[c.clave] = ind;
        if (!ind || !contacto) continue;
        if (esSimulado(contacto) || esSimulado(ind)) {
          log.accion('ACTUALIZAR', `Contact '${c.nombre} ${c.apellido}': IndividualId -> ${ind}`);
          continue;
        }
        const actual = await sf.query(org, `SELECT IndividualId FROM Contact WHERE Id = '${contacto}'`);
        if (actual.records[0]?.IndividualId === ind) continue;
        if (!ejecutar) {
          log.accion('ACTUALIZAR', `Contact '${c.nombre} ${c.apellido}' (${contacto}): IndividualId -> ${ind}`);
          continue;
        }
        const u = await sf.actualizarRegistro(org, 'Contact', contacto, { IndividualId: ind });
        if (u.ok) {
          log.info('ACTUALIZAR', `Contact '${c.nombre} ${c.apellido}' (${contacto}): IndividualId -> ${ind}`);
          log.contar('Contact', 'actualizados');
        } else {
          log.info('BLOQUEADO', `Contact '${c.nombre} ${c.apellido}': no se pudo vincular el Individual (${traducirMensaje(u.message)}).`);
          log.contar('Contact', 'bloqueados');
        }
      }
    }
  });

  await paso('Asset', async () => {
    for (const h of SEMILLA.hogares.filter((x) => x.plan)) {
      const p = h.plan;
      const cuenta = ids.cuentas[h.clave];
      const contacto = ids.contactos[h.clave];
      const mascota = ids.mascotas[claveMascota(h.clave, p.mascota)];
      await asegurar({
        objeto: 'Asset', nombre: p.nombre,
        buscar: cuenta && !esSimulado(cuenta) ? `SELECT Id FROM Asset WHERE Name = '${escaparSoql(p.nombre)}' AND AccountId = '${cuenta}'` : null,
        dependencias: [cuenta, contacto, mascota, ids.productos[p.producto]],
        valores: {
          Name: p.nombre, AccountId: cuenta, ContactId: contacto, Product2Id: ids.productos[p.producto],
          Mascota__c: mascota, Valor_Mensual__c: SEMILLA.planes.find((x) => x.codigo === p.producto).precio,
          Status: p.estadoAsset, Description: MARCA, PurchaseDate: p.fechaCompra, UsageEndDate: p.fechaFin, ...monedaDe('Asset')
        }
      });
    }
  });

  await paso('Cita', async () => {
    for (const h of SEMILLA.hogares) {
      for (const c of citasDe(h)) {
        const mascota = ids.mascotas[claveMascota(h.clave, c.mascota)];
        const sede = ids.sedes[c.sede];
        const contacto = ids.contactos[h.clave];
        await asegurar({
          objeto: 'Cita__c', nombre: `${c.mascota} ${c.tipo} ${c.inicio}`,
          buscar: mascota && !esSimulado(mascota) ? `SELECT Id FROM Cita__c WHERE Mascota__c = '${mascota}' AND Inicio__c = ${c.inicio.replace('.000Z', 'Z')}` : null,
          dependencias: [mascota, sede, contacto],
          valores: {
            Mascota__c: mascota, Contacto__c: contacto, Sede__c: sede, Tipo__c: c.tipo, Estado__c: c.estado,
            Inicio__c: c.inicio, Fin__c: c.fin, Valor_Cobrado__c: c.valorCobrado, Notas__c: MARCA, ...monedaDe('Cita__c')
          }
        });
      }
    }
  });

  await paso('Propositos', async () => {
    if (!pre.privacidad) { log.info('OMITIR', 'DataUsePurpose no disponible: se omiten los propositos.'); return; }
    for (const nombre of SEMILLA.propositosPrivacidad) {
      ids.purposes[nombre] = await asegurar({
        objeto: 'DataUsePurpose', nombre,
        buscar: `SELECT Id FROM DataUsePurpose WHERE Name = '${escaparSoql(nombre)}'`,
        valores: { Name: nombre }
      });
    }
  });

  await paso('Consentimientos', async () => {
    if (!pre.privacidad) { log.info('OMITIR', 'Consentimientos omitidos: privacidad no disponible.'); return; }
    const ahora = new Date().toISOString();
    for (const h of SEMILLA.hogares) {
      for (const cons of h.consentimientos) {
        const party = ids.individuos[h.clave];
        const purpose = ids.purposes[cons.proposito];
        const nombre = `${h.contacto.nombre} ${h.contacto.apellido} · ${cons.proposito}`;
        await asegurar({
          objeto: 'ContactPointTypeConsent', nombre: `${nombre} (${cons.estado})`,
          buscar: party && purpose && !esSimulado(party) && !esSimulado(purpose)
            ? `SELECT Id FROM ContactPointTypeConsent WHERE PartyId = '${party}' AND DataUsePurposeId = '${purpose}'`
            : null,
          dependencias: [party, purpose],
          valores: {
            Name: `${nombre} (${cons.estado})`, PartyId: party, DataUsePurposeId: purpose, PrivacyConsentStatus: cons.estado,
            CaptureContactPointType: SEMILLA.canalConsentimiento.valor, EffectiveFrom: ahora, CaptureDate: ahora,
            CaptureSource: MARCA
          }
        });
      }
    }
  });

  // Verificacion final (solo lectura): cuenta lo que lleva la marca.
  if (ejecutar) {
    log.info('VERIFICAR', 'Conteo de registros con la marca de la semilla:');
    // Description (texto largo) no se puede filtrar en SOQL: se cuentan por el prefijo QA- del nombre.
    const conteos = [['Account', "Name LIKE 'QA-%'"], ['Contact', "Account.Name LIKE 'QA-%'"], ['Asset', "Name LIKE 'QA-%'"]];
    for (const [objeto, filtro] of conteos) {
      const r = await sf.query(org, `SELECT COUNT(Id) n FROM ${objeto} WHERE ${filtro}`);
      log.info('VERIFICAR', `${objeto} con prefijo QA-: ${r.records[0]?.n ?? '?'}`);
    }
    log.info('VERIFICAR', `Control de F4: Carolina suma ${SEMILLA.controles.carolinaTotalCSVCOP} COP en el CSV (${SEMILLA.controles.carolinaPuntosCSV} puntos). El insight de Data 360 lo calcula.`);
  } else {
    log.info('VERIFICAR', `Control de F4: Carolina suma ${SEMILLA.controles.carolinaTotalCSVCOP} COP en el CSV (${SEMILLA.controles.carolinaPuntosCSV} puntos).`);
  }

  log.tablaResumen();
}

ejecutarPrincipal(principal);
