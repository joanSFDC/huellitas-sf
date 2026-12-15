#!/usr/bin/env node
// Limpia los datos de plantilla SDO (demo de Salesforce) de una org.
// Por defecto SIMULA. Para escribir: --ejecutar.
// Nunca borra ningun User: solo los desactiva, con las reglas de lib/usuarios.mjs.
import * as sf from './lib/sf.mjs';
import { ejecutarPrincipal, iniciar, pasoActivo } from './lib/bootstrap.mjs';
import { borrarObjeto } from './lib/borrado.mjs';
import { filtroNoProtegido, condicionesProtegido, CFG } from './lib/proteccion.mjs';
import { cargarDatosUsuarios, desactivarUsuarios, planUsuarios } from './lib/usuarios.mjs';
import { muestra } from './lib/log.mjs';

const PROPIOS = ['Mascota__c', 'Cita__c', 'Vacuna_Aplicada__c', 'Sede__c', 'Umbral_Nivel__c', 'Pregunta_Preconsulta__c'];
const FUERA_DE_ALCANCE = ['Contract', 'Campaign', 'Entitlement', 'BusinessHours', 'Pricebook2', 'Individual', 'ContactPointTypeConsent'];

function mapaNombres(registros, campo = 'Name') {
  return new Map(registros.map((r) => [r.Id, r[campo] ?? r.Id]));
}

async function consultar(org, log, soql, objeto) {
  const r = await sf.query(org, soql);
  if (!r.ok) {
    log.error(`${objeto}: la consulta fallo (${r.message}). Se omite el paso.`);
    return null;
  }
  return r.records;
}

async function principal() {
  const arranque = await iniciar('limpiar-plantilla-sdo');
  if (!arranque) return;
  const { opciones, log, info } = arranque;
  const org = opciones.org;
  const cliUsername = info.username;
  const creadoAntes = opciones.creadoAntesDe;
  const pasos = [];
  // Cuentas cuyos contactos se conservan (usuario activo ligado). Lo llena limpiarContactos.
  let contactosOmitidos = new Set();

  const datos = await cargarDatosUsuarios(org, log);
  // Usuarios que quedaran activos tras la limpieza: sus contactos y cuentas NO se borran.
  const usuariosQueSeQuedan = new Set();
  if (!opciones.omitirUsuarios) {
    const ext = planUsuarios(datos, { excluidos: opciones.excluirUsuarios, cliUsername, fase: 'externos' });
    const int = planUsuarios(datos, { excluidos: opciones.excluirUsuarios, cliUsername, fase: 'internos' });
    const seDesactivan = new Set([...ext.desactivar, ...int.desactivar].map((u) => u.Id));
    for (const u of datos.usuarios) if (!seDesactivan.has(u.Id)) usuariosQueSeQuedan.add(u.Id);
  } else {
    for (const u of datos.usuarios) usuariosQueSeQuedan.add(u.Id);
  }
  const contactosConUsuarioQueSeQueda = new Set(datos.usuarios.filter((u) => usuariosQueSeQuedan.has(u.Id) && u.ContactId).map((u) => u.ContactId));
  const cuentasConUsuarioQueSeQueda = new Set(datos.usuarios.filter((u) => usuariosQueSeQuedan.has(u.Id) && u.AccountId).map((u) => u.AccountId));

  pasos.push({ nombre: 'Task', run: () => borrarPlanos('Task', 'Subject') });
  pasos.push({ nombre: 'Event', run: () => borrarPlanos('Event', 'Subject') });
  pasos.push({ nombre: 'Order', run: () => limpiarOrdenes() });
  pasos.push({ nombre: 'Opportunity', run: () => borrarPlanos('Opportunity', 'Name') });
  pasos.push({ nombre: 'Case', run: () => borrarPlanos('Case', 'CaseNumber') });
  pasos.push({ nombre: 'Asset', run: () => borrarPlanos('Asset', 'Name') });
  pasos.push({ nombre: 'Lead', run: () => borrarPlanos('Lead', 'Name') });
  pasos.push({ nombre: 'PricebookEntry', run: () => limpiarPrecios() });
  pasos.push({ nombre: 'Product2', run: () => borrarPlanos('Product2', 'Name') });
  if (!opciones.omitirUsuarios) pasos.push({ nombre: 'UsuariosExternos', run: () => desactivarUsuarios({ org, log, datos, fase: 'externos', excluidos: opciones.excluirUsuarios, cliUsername }) });
  pasos.push({ nombre: 'Contact', run: () => limpiarContactos() });
  pasos.push({ nombre: 'Account', run: () => limpiarCuentas() });
  if (!opciones.omitirUsuarios) pasos.push({ nombre: 'UsuariosInternos', run: () => desactivarUsuarios({ org, log, datos, fase: 'internos', excluidos: opciones.excluirUsuarios, cliUsername }) });
  pasos.push({ nombre: 'Informativo', run: () => informativo() });

  async function borrarPlanos(objeto, campoNombre) {
    const filtro = filtroNoProtegido(objeto, { creadoAntesDe: creadoAntes });
    const regs = await consultar(org, log, `SELECT Id, ${campoNombre} FROM ${objeto} ${filtro}`, objeto);
    if (regs === null) return;
    const nombres = mapaNombres(regs, campoNombre);
    await borrarObjeto({ org, sobject: objeto, ids: regs.map((r) => r.Id), nombres, log, etiqueta: objeto });
  }

  async function limpiarOrdenes() {
    const filtro = filtroNoProtegido('Order', { creadoAntesDe: creadoAntes });
    const todas = await consultar(org, log, `SELECT Id, OrderNumber, StatusCode FROM Order ${filtro}`, 'Order');
    if (todas === null) return;
    const activas = todas.filter((o) => o.StatusCode === CFG.estadoOrderActivado);
    if (activas.length > 0) {
      log.info('ACTUALIZAR-PREVIO', `Order: ${activas.length} ordenes ${CFG.estadoOrderActivado} pasan a ${CFG.estadoOrderBorrador} para poder borrarlas.`);
      for (const o of activas) log.accion('ACTUALIZAR', `Order '${o.OrderNumber}' (${o.Id}): StatusCode ${CFG.estadoOrderActivado} -> ${CFG.estadoOrderBorrador}`);
      if (log.ejecutar) {
        const r = await sf.actualizarBulk(org, 'Order', activas.map((o) => ({ Id: o.Id, StatusCode: CFG.estadoOrderBorrador })));
        if (!r.ok) log.advertencia(`Order: la actualizacion a ${CFG.estadoOrderBorrador} devolvio error (${r.message}).`);
        log.contar('Order', 'actualizados', activas.length);
      }
    }
    await borrarObjeto({ org, sobject: 'Order', ids: todas.map((o) => o.Id), nombres: mapaNombres(todas, 'OrderNumber'), log, etiqueta: 'Order' });
  }

  async function limpiarPrecios() {
    const protegidas = condicionesProtegido('Product2', 'Product2.');
    const filtro = protegidas.length ? `WHERE NOT (${protegidas.join(' OR ')})` : '';
    const regs = await consultar(org, log, `SELECT Id, Product2.Name, Pricebook2.IsStandard FROM PricebookEntry ${filtro}`, 'PricebookEntry');
    if (regs === null) return;
    // Primero las entradas de listas de precios no estandar, luego las estandar.
    const noEstandar = regs.filter((r) => r.Pricebook2?.IsStandard !== true);
    const estandar = regs.filter((r) => r.Pricebook2?.IsStandard === true);
    const nombres = new Map(regs.map((r) => [r.Id, `${r.Product2?.Name ?? '?'} (${r.Pricebook2?.IsStandard ? 'lista estandar' : 'lista no estandar'})`]));
    await borrarObjeto({ org, sobject: 'PricebookEntry', ids: noEstandar.map((r) => r.Id), nombres, log, etiqueta: 'PricebookEntry' });
    await borrarObjeto({ org, sobject: 'PricebookEntry', ids: estandar.map((r) => r.Id), nombres, log, etiqueta: 'PricebookEntry' });
  }

  async function limpiarContactos() {
    const filtro = filtroNoProtegido('Contact', { creadoAntesDe: creadoAntes });
    const regs = await consultar(org, log, `SELECT Id, Name, AccountId FROM Contact ${filtro}`, 'Contact');
    if (regs === null) return;
    const bloqueados = [];
    const aBorrar = [];
    for (const c of regs) {
      if (contactosConUsuarioQueSeQueda.has(c.Id)) {
        bloqueados.push(c);
        log.info('OMITIR', `Contact '${c.Name}' (${c.Id}): tiene un usuario de portal que sigue activo`);
        log.contar('Contact', 'omitidos');
      } else aBorrar.push(c);
    }
    await borrarObjeto({ org, sobject: 'Contact', ids: aBorrar.map((c) => c.Id), nombres: mapaNombres(aBorrar), log, etiqueta: 'Contact' });
    contactosOmitidos = new Set(bloqueados.map((c) => c.AccountId).filter(Boolean));
  }

  async function limpiarCuentas() {
    const filtro = filtroNoProtegido('Account', { creadoAntesDe: creadoAntes });
    const regs = await consultar(org, log, `SELECT Id, Name FROM Account ${filtro}`, 'Account');
    if (regs === null) return;
    const contratos = await consultar(org, log, 'SELECT AccountId FROM Contract WHERE AccountId != null', 'Contract');
    const conContrato = new Set((contratos ?? []).map((c) => c.AccountId));
    const aBorrar = [];
    for (const a of regs) {
      let motivo = null;
      if (conContrato.has(a.Id)) motivo = 'tiene Contract (fuera de alcance de la limpieza)';
      else if (cuentasConUsuarioQueSeQueda.has(a.Id)) motivo = 'tiene un usuario de portal que sigue activo';
      else if (contactosOmitidos.has(a.Id)) motivo = 'tiene contactos que siguen ligados a un usuario activo';
      if (motivo) {
        log.info('OMITIR', `Account '${a.Name}' (${a.Id}): ${motivo}`);
        log.contar('Account', 'omitidos');
      } else aBorrar.push(a);
    }
    await borrarObjeto({ org, sobject: 'Account', ids: aBorrar.map((a) => a.Id), nombres: mapaNombres(aBorrar), log, etiqueta: 'Account' });
  }

  async function informativo() {
    for (const o of PROPIOS) log.info('OMITIR', `${o}: objeto propio del proyecto. Lo gestiona limpiar-semilla.mjs, no esta limpieza.`);
    for (const o of FUERA_DE_ALCANCE) log.info('OMITIR', `${o}: fuera de alcance de la limpieza (ver el plan).`);
  }

  const total = pasos.length;
  let n = 0;
  for (const paso of pasos) {
    n++;
    if (!pasoActivo(opciones, paso.nombre)) continue;
    log.paso(n, total, paso.nombre);
    await paso.run();
  }
  log.tablaResumen();
}

ejecutarPrincipal(principal);
