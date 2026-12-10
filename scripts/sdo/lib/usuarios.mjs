// Reglas de usuarios. REGLA DURA: un User NUNCA se borra. Solo se desactiva (IsActive = false),
// y solo si cumple TODAS las condiciones de desactivable(). Este modulo no tiene ninguna
// ruta de borrado sobre User; el test "sin-delete-user" lo verifica en el codigo.
import * as sf from './sf.mjs';
import { CFG } from './proteccion.mjs';

// Lista de usuarios con los datos que necesitan las reglas. No escribe nada.
export async function cargarDatosUsuarios(org, log) {
  const usuarios = await sf.query(org, `SELECT Id, Name, Username, Email, IsActive, UserType, LastLoginDate, Profile.Name, Profile.PermissionsModifyAllData, ContactId, AccountId FROM User WHERE IsActive = true`);
  if (!usuarios.ok) throw new Error(`No se pudieron leer los usuarios: ${usuarios.message}`);

  const psa = await sf.query(org, `SELECT AssigneeId, PermissionSet.Name FROM PermissionSetAssignment WHERE PermissionSet.Name LIKE 'Huellitas_%' OR PermissionSet.Name LIKE 'Asesor_%' OR PermissionSet.Name = 'Administracion_precios'`);
  const psg = await sf.query(org, `SELECT AssigneeId, PermissionSetGroup.DeveloperName FROM PermissionSetAssignment WHERE PermissionSetGroupId != null`);

  // Si no se pueden leer las referencias (p. ej. por seguridad a nivel de campo), NO se asume que no existen:
  // desactivarUsuarios se niega a ejecutar.
  const sedes = await sf.query(org, `SELECT Administradora__c FROM Sede__c WHERE Administradora__c != null`);
  const citas = await sf.query(org, `SELECT Veterinario__c FROM Cita__c WHERE Veterinario__c != null`);
  const referenciasCompletas = sedes.ok && citas.ok;
  if (!referenciasCompletas) {
    log.advertencia(`No se pudieron leer las referencias de usuarios (Sede__c.Administradora__c / Cita__c.Veterinario__c): ${sedes.message || citas.message}`);
  }

  const conPermisosProtegidos = new Set();
  for (const r of psa.ok ? psa.records : []) conPermisosProtegidos.add(r.AssigneeId);
  for (const r of psg.ok ? psg.records : []) {
    const nombre = r.PermissionSetGroup?.DeveloperName ?? '';
    if (CFG.gruposPermisosProtegidos.includes(nombre)) conPermisosProtegidos.add(r.AssigneeId);
  }
  const administradoras = new Set((sedes.records ?? []).map((s) => s.Administradora__c));
  const veterinarios = new Set((citas.records ?? []).map((c) => c.Veterinario__c));

  return {
    usuarios: usuarios.records,
    conPermisosProtegidos,
    administradoras,
    veterinarios,
    referenciasCompletas
  };
}

// Devuelve { motivoProteccion } o null si el usuario se puede desactivar.
// Cada condicion corresponde a un punto de la seccion 5 del plan.
export function motivoProteccion(u, datos, excluidos, cliUsername) {
  if (u.IsActive !== true) return 'ya esta inactivo';
  if (u.Username === cliUsername) return 'es el usuario de la CLI';
  if (u.LastLoginDate) return `tiene inicio de sesion (${String(u.LastLoginDate).slice(0, 10)})`;
  if (!CFG.tiposUsuarioDesactivables.includes(u.UserType)) return `tipo de usuario ${u.UserType} (integracion o sistema)`;
  if (!CFG.perfilesPlantilla.includes(u.Profile?.Name)) return `perfil ${u.Profile?.Name} no es de plantilla`;
  if (u.Profile?.Name === 'System Administrator' || u.Profile?.PermissionsModifyAllData === true) return 'administrador';
  const correo = `${u.Username ?? ''} ${u.Email ?? ''}`.toLowerCase();
  if (CFG.dominiosUsuarioProtegidos.some((d) => correo.includes(d))) return 'usuario del equipo Huellitas';
  if (datos.conPermisosProtegidos.has(u.Id)) return 'tiene permission set o grupo de Huellitas';
  if (datos.administradoras.has(u.Id)) return 'es administradora de una sede';
  if (datos.veterinarios.has(u.Id)) return 'es veterinario de una cita';
  if (excluidos.includes(u.Username)) return 'esta en --excluir-usuarios';
  return null;
}

// Separa usuarios en desactivables y protegidos. fase: 'externos' (no Standard) o 'internos' (Standard).
export function planUsuarios(datos, { excluidos = [], cliUsername = '', fase }) {
  const desactivar = [];
  const protegidos = [];
  for (const u of datos.usuarios) {
    const esExterno = u.UserType !== 'Standard';
    if (fase === 'externos' && !esExterno) continue;
    if (fase === 'internos' && esExterno) continue;
    const motivo = motivoProteccion(u, datos, excluidos, cliUsername);
    if (motivo) protegidos.push({ usuario: u, motivo });
    else desactivar.push(u);
  }
  return { desactivar, protegidos };
}

// Ejecuta el plan de usuarios: en simulacion solo registra; en ejecucion desactiva con update bulk.
export async function desactivarUsuarios({ org, log, datos, fase, excluidos, cliUsername }) {
  if (datos.referenciasCompletas === false) {
    log.info('BLOQUEADO', `User (${fase}): no se desactiva a nadie porque no se pudieron leer las referencias de sede y veterinario. Revisa el acceso de campo del usuario de la CLI.`);
    log.contar('User', 'bloqueados');
    return { desactivados: 0 };
  }
  const plan = planUsuarios(datos, { excluidos, cliUsername, fase });
  const etiqueta = 'User';
  for (const { usuario, motivo } of plan.protegidos) {
    log.info('OMITIR', `${etiqueta} '${usuario.Name}' (${usuario.Username}): ${motivo}`);
    log.contar(etiqueta, 'omitidos');
  }
  log.contar(etiqueta, 'encontrados', plan.desactivar.length);
  if (plan.desactivar.length === 0) {
    log.info('SIN-DATOS', `${etiqueta} (${fase}): ningun usuario cumple las condiciones para desactivarse.`);
    return { desactivados: 0 };
  }
  for (const u of plan.desactivar) {
    log.accion('ACTUALIZAR', `User '${u.Name}' (${u.Username}) perfil ${u.Profile?.Name}: IsActive true -> false`);
  }
  if (!log.ejecutar) {
    log.contar(etiqueta, 'actualizados', plan.desactivar.length);
    return { desactivados: plan.desactivar.length };
  }
  // Se desactiva con update bulk: nunca se llama a delete sobre User.
  const r = await sf.actualizarBulk(org, 'User', plan.desactivar.map((u) => ({ Id: u.Id, IsActive: 'false' })));
  if (!r.ok) {
    log.info('BLOQUEADO', `User (${plan.desactivar.length}): ${r.message}`);
    log.contar(etiqueta, 'bloqueados', plan.desactivar.length);
    return { desactivados: 0 };
  }
  log.contar(etiqueta, 'actualizados', plan.desactivar.length);
  return { desactivados: plan.desactivar.length };
}
