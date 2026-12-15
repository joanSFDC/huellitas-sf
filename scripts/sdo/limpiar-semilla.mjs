#!/usr/bin/env node
// Borra SOLO la semilla que creo cargar-semilla.mjs. Usa el manifiesto datos/semilla.json
// y exige la marca QA-semilla-huellitas. No usa filtros genericos (nada de LIKE 'QA-%').
// Por defecto SIMULA. Para escribir: --ejecutar.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sf from './lib/sf.mjs';
import { ejecutarPrincipal, iniciar, pasoActivo } from './lib/bootstrap.mjs';
import { borrarObjeto } from './lib/borrado.mjs';
import { cargarConfig } from './lib/guardas.mjs';

const SEMILLA = cargarConfig('../datos/semilla.json');
const MARCA = SEMILLA.marca;
const { escaparSoql } = sf;
const lista = (xs) => xs.map((x) => `'${escaparSoql(x)}'`).join(',');
// Codigos de las 6 sedes de RB-base-03 (solo se usan para leer, y solo se borran con --incluir-sedes).
const CODIGOS_SEDE = ['BOG', 'CHI', 'MED', 'ENV', 'CAL', 'BUC'];

async function principal() {
  const arranque = await iniciar('limpiar-semilla');
  if (!arranque) return;
  const { opciones, log } = arranque;
  const org = opciones.org;

  const nombresCuentas = SEMILLA.hogares.map((h) => h.cuenta);
  const ids = {};

  // Fase 1: leer todo lo que se va a borrar (antes de borrar nada, para que los vinculos existan).
  async function leer(clave, soql, objeto) {
    const r = await sf.query(org, soql);
    if (!r.ok) { log.error(`${objeto}: la consulta fallo (${r.message}).`); ids[clave] = []; return; }
    ids[clave] = r.records;
  }

  await leer('cuentas', `SELECT Id, Name, Description FROM Account WHERE Name IN (${lista(nombresCuentas)})`, 'Account');
  const idsCuentas = ids.cuentas.map((c) => c.Id);
  await leer('contactos', `SELECT Id, FirstName, LastName, AccountId, Description, IndividualId FROM Contact WHERE AccountId IN (${lista(idsCuentas.length ? idsCuentas : [''])})`, 'Contact');
  const nombresContactos = SEMILLA.hogares.map((h) => `${h.contacto.nombre}|${h.contacto.apellido}`);
  ids.contactos = ids.contactos.filter((c) => nombresContactos.includes(`${c.FirstName}|${c.LastName}`));
  // Mascota__c no lleva marca: solo se toman mascotas de hogares que SI llevan la marca.
  const idsCuentasMarcadas = ids.cuentas.filter((c) => c.Description === MARCA).map((c) => c.Id);
  await leer('mascotas', `SELECT Id, Name, Hogar__c FROM Mascota__c WHERE Hogar__c IN (${lista(idsCuentas.length ? idsCuentas : [''])})`, 'Mascota__c');
  const nombresMascotas = SEMILLA.hogares.flatMap((h) => h.mascotas.map((m) => m.nombre));
  ids.mascotas = ids.mascotas.filter((m) => nombresMascotas.includes(m.Name) && idsCuentasMarcadas.includes(m.Hogar__c));
  await leer('assets', `SELECT Id, Name, Description FROM Asset WHERE AccountId IN (${lista(idsCuentas.length ? idsCuentas : [''])})`, 'Asset');
  ids.assets = ids.assets.filter((a) => a.Description === MARCA);

  const idsMascotas = ids.mascotas.map((m) => m.Id);
  // Solo los Individual de contactos con la marca: nunca los de contactos ajenos con el mismo nombre.
  const ind = ids.contactos.filter((c) => c.Description === MARCA).map((c) => c.IndividualId).filter(Boolean);
  const idsContactos = ids.contactos.map((c) => c.Id);
  const fechaCita = SEMILLA.hogares.find((h) => h.citaAtendida)?.citaAtendida.inicio.replace('.000Z', 'Z');
  await leer('citas', idsMascotas.length && fechaCita
    ? `SELECT Id, Notas__c, Mascota__c FROM Cita__c WHERE Mascota__c IN (${lista(idsMascotas)}) AND Inicio__c = ${fechaCita}`
    : `SELECT Id FROM Cita__c WHERE Id = null`, 'Cita__c');
  ids.citas = ids.citas.filter((c) => c.Notas__c === MARCA);
  await leer('consents', ind.length
    ? `SELECT Id FROM ContactPointTypeConsent WHERE PartyId IN (${lista(ind)}) AND CaptureSource = '${MARCA}'`
    : `SELECT Id FROM ContactPointTypeConsent WHERE Id = null`, 'ContactPointTypeConsent');
  ids.individuos = ind.length ? (await sf.query(org, `SELECT Id, LastName FROM Individual WHERE Id IN (${lista(ind)})`)).records : [];
  const codigosProd = SEMILLA.catalogoTienda.map((p) => p.sku).concat(SEMILLA.planes.map((p) => p.codigo), [SEMILLA.bultoCanje.codigo]);
  await leer('productos', `SELECT Id, Name, ProductCode, Description FROM Product2 WHERE ProductCode IN (${lista(codigosProd)})`, 'Product2');
  ids.productos = ids.productos.filter((p) => p.Description?.includes(MARCA));
  const idsProd = ids.productos.map((p) => p.Id);
  await leer('precios', idsProd.length ? `SELECT Id, Product2.Name FROM PricebookEntry WHERE Product2Id IN (${lista(idsProd)})` : `SELECT Id FROM PricebookEntry WHERE Id = null`, 'PricebookEntry');
  await leer('umbral', `SELECT Id, Name FROM Umbral_Nivel__c WHERE Clave__c = '${SEMILLA.umbral.clave}'`, 'Umbral_Nivel__c');
  await leer('sedes', `SELECT Id, Name, Codigo__c FROM Sede__c WHERE Codigo__c IN (${lista(CODIGOS_SEDE)})`, 'Sede__c');
  await leer('propositos', `SELECT Id, Name FROM DataUsePurpose WHERE Name IN (${lista(SEMILLA.propositosPrivacidad)})`, 'DataUsePurpose');

  // Cuentas sin marca: se omiten y se explican.
  const cuentasSinMarca = ids.cuentas.filter((c) => c.Description !== MARCA);
  for (const c of cuentasSinMarca) log.info('OMITIR', `Account '${c.Name}' (${c.Id}): sin marca de la semilla (${MARCA}). No se borra.`);
  const cuentas = ids.cuentas.filter((c) => c.Description === MARCA);
  const contactosSinMarca = ids.contactos.filter((c) => c.Description !== MARCA);
  for (const c of contactosSinMarca) log.info('OMITIR', `Contact '${c.FirstName} ${c.LastName}' (${c.Id}): sin marca de la semilla. No se borra.`);
  const contactos = ids.contactos.filter((c) => c.Description === MARCA);

  const pasos = [
    ['ContactPointTypeConsent', () => borrarObjeto({ org, sobject: 'ContactPointTypeConsent', ids: ids.consents.map((c) => c.Id), log, etiqueta: 'ContactPointTypeConsent' })],
    ['Cita', () => borrarObjeto({ org, sobject: 'Cita__c', ids: ids.citas.map((c) => c.Id), log, etiqueta: 'Cita__c' })],
    ['Asset', () => borrarObjeto({ org, sobject: 'Asset', ids: ids.assets.map((a) => a.Id), nombres: new Map(ids.assets.map((a) => [a.Id, a.Name])), log, etiqueta: 'Asset' })],
    ['Mascota', () => borrarObjeto({ org, sobject: 'Mascota__c', ids: idsMascotas, nombres: new Map(ids.mascotas.map((m) => [m.Id, m.Name])), log, etiqueta: 'Mascota__c' })],
    ['Contact', () => borrarObjeto({ org, sobject: 'Contact', ids: contactos.map((c) => c.Id), nombres: new Map(contactos.map((c) => [c.Id, `${c.FirstName} ${c.LastName}`])), log, etiqueta: 'Contact' })],
    ['Individual', () => borrarObjeto({ org, sobject: 'Individual', ids: ids.individuos.map((i) => i.Id), nombres: new Map(ids.individuos.map((i) => [i.Id, i.LastName])), log, etiqueta: 'Individual' })],
    ['Account', () => borrarObjeto({ org, sobject: 'Account', ids: cuentas.map((c) => c.Id), nombres: new Map(cuentas.map((c) => [c.Id, c.Name])), log, etiqueta: 'Account' })],
    ['PricebookEntry', () => borrarObjeto({ org, sobject: 'PricebookEntry', ids: ids.precios.map((p) => p.Id), nombres: new Map(ids.precios.map((p) => [p.Id, p.Product2?.Name])), log, etiqueta: 'PricebookEntry' })],
    ['Product2', () => borrarObjeto({ org, sobject: 'Product2', ids: ids.productos.map((p) => p.Id), nombres: new Map(ids.productos.map((p) => [p.Id, p.Name])), log, etiqueta: 'Product2' })],
    ['Umbral', () => opciones.conservarUmbral
      ? (log.info('OMITIR', 'Umbral_Nivel__c: --conservar-umbral activo.'), Promise.resolve())
      : borrarObjeto({ org, sobject: 'Umbral_Nivel__c', ids: ids.umbral.map((u) => u.Id), nombres: new Map(ids.umbral.map((u) => [u.Id, u.Name])), log, etiqueta: 'Umbral_Nivel__c' })],
    ['Sedes', () => opciones.incluirSedes
      ? borrarObjeto({ org, sobject: 'Sede__c', ids: ids.sedes.map((s) => s.Id), nombres: new Map(ids.sedes.map((s) => [s.Id, s.Name])), log, etiqueta: 'Sede__c' })
      : (log.info('OMITIR', 'Sede__c: las sedes se conservan (usa --incluir-sedes para borrarlas).'), Promise.resolve())],
    ['Propositos', () => opciones.incluirPropositos
      ? borrarObjeto({ org, sobject: 'DataUsePurpose', ids: ids.propositos.map((p) => p.Id), nombres: new Map(ids.propositos.map((p) => [p.Id, p.Name])), log, etiqueta: 'DataUsePurpose' })
      : (log.info('OMITIR', 'DataUsePurpose: se conservan (usa --incluir-propositos para borrarlos).'), Promise.resolve())]
  ];

  let n = 0;
  for (const [nombre, run] of pasos) {
    n++;
    if (!pasoActivo(opciones, nombre)) continue;
    log.paso(n, pasos.length, nombre);
    await run();
  }
  log.tablaResumen();
}

ejecutarPrincipal(principal);
