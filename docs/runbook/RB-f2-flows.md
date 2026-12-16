# Paso manual RB-f2-flows: activar los Flows de f2-s1 "Pedir una cita", f2-s2 "Mover o cancelar una cita", f2-s4 "Poner un reclamo" y f2-s5 "Una urgencia de noche"

## Id

RB-f2-flows. Lleva el frente (f2) y un nombre corto en lugar del número `[nn]` que pide `CONTRIBUTING.md` §6. La HU (`docs/hu/hu_f2_service.md`, líneas 128, 239, 462 y 574) lo llama "RB-base-flows"; la HU (línea 768) dice que Joan y Duván asignan la numeración final, así que si la cambian, solo cambia el nombre del archivo.

## HU

f2-s1 "Pedir una cita", f2-s2 "Mover o cancelar una cita" y f2-s5 "Una urgencia de noche". Decisiones de arquitectura que lo sustentan: ADR-005 (las franjas libres se calculan), ADR-006 (urgencias), ADR-016 y ADR-027 (los pendientes son una Task cuyo dueño es una cola; en urgencias la guardia llama por teléfono), ADR-022 (las citas son de la cola de la sede), ADR-036 (agendar crea la cita solo cuando la clienta elige la franja), ADR-037 (regla del domingo) y ADR-039 (la sede de urgencias sale de `Sede__c`, no está fija). ADR-027 y ADR-039 siguen pendientes de aprobación.

Los Flows de f2-s1 viajaron en el PR `feat(flow/f2): pedir cita` (#20, ya fusionado). Los de f2-s2 viajaron en el PR #27 / #32 (ya fusionados). Los de f2-s5 viajan en el PR #34 (rama `feat/flow/f2-s5-atender-urgencia`). Los de f2-s4 viajan en el PR `[f2-s4] Poner un reclamo` (rama `feat/agent/f2-s4-poner-reclamo`); el resto de sus pasos manuales está en RB-f2-reclamos. Este paso solo los activa.

Es el runbook común para activar los Flows del frente 2: la HU lo cita también en f2-s3 y f2-s4. Cada PR de esas historias agrega sus Flows a la tabla de abajo.

## ¿Por qué no viaja por metadata?

Los Flows sí se despliegan por metadata, pero deben llegar inactivos (`<status>Draft</status>` en el XML) para que nadie ejecute un Flow a medias en la Org Core, por ejemplo antes de que existan las colas de las sedes. Activarlos es un paso manual: el pipeline no lo hace. Además, un Flow solo puede ser acción de Agentforce cuando está activo.
- [Flow (Metadata API): campo `status`](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_visual_workflow.htm)

## Prerrequisitos

- Quien ejecuta tiene el permiso "Manage Flow".
- Se ejecuta después de RB-base-03 (las sedes y su campo `Cola__c`) y de RB-base-05 (los Flows globales de identidad).
- **PR global desplegado y activado.** `Hogar_ListarPorContacto` (PR global #24, ya fusionado) está desplegado en la Org Core y activo, según RB-base-05. Los Flows de f2-s2 y los nuevos `Cita_Agendar` y `Mascota_ListarPorContacto` lo llaman como subflujo: si no existe, el despliegue de esos Flows falla; si existe pero está inactivo, fallan al ejecutarse. El PR de f2-s2 se despliega después del PR global.
- Los PR de f2-s1 (#20) y de f2-s2 están fusionados y desplegados en la Org Core. Llegan los Flows (inactivos), `Tipo_Cita__mdt` con su campo `Duracion_Minutos__c` y el registro `Tipo_Cita.VACUNA` (30 minutos, `customMetadata/Tipo_Cita.VACUNA.md-meta.xml`) y la vista `Agenda_Sede_Chia`.
- Los objetos y la configuración de los que dependen los Flows existen en la Org Core (los mismos de RB-base-05): `MessagingEndUser` (Messaging habilitado), la opción "Contactos en varias cuentas" (`AccountContactRelation`) y el tipo de registro `Hogar` de `Account`.
- Existen las colas de las sedes (por ejemplo `Cola_Chia`) y cada sede tiene su nombre en `Sede__c.Cola__c`. Las colas de sede y la de urgencias admiten `Task` (PR #23, ya fusionado): `Pendiente_RetomarConversacion` crea una Task cuyo dueño es la cola de la sede.
- El usuario del agente es miembro de las colas de las 6 sedes (`Cola_Bogota`, `Cola_Chia`, `Cola_Medellin`, `Cola_Envigado`, `Cola_Cali` y `Cola_Bucaramanga`), con los grupos `Grupo_Sede_*` que ellas incluyen. Se hace en RB-base-04, paso 3. Sin eso no puede crear ni dejar citas y Tasks a nombre de la cola de una sede.
- Permisos del usuario con el que corren los Flows (el del agente). Sin ellos los Flows fallan, por ejemplo en `Buscar_contacto`:
  - Leer `Contact`, `Mascota__c`, `Sede__c`, `Account`, `AccountContactRelation` y `MessagingEndUser`.
  - Leer, crear y editar `Cita__c`, con edición de sus campos `Contacto__c` y `Tipo__c` (los escribe `Cita_Agendar`; PR #21, ya fusionado) y de los campos de cambio `Estado__c`, `Motivo_Cancelacion__c`, `Canal_Cambio__c`, `Fecha_Cambio__c` y `Cita_Origen__c` (los escriben `Cita_Cancelar` y `Cita_Mover`).
  - Crear `Task`. Además del permiso de objeto, hace falta el permiso de sistema "Edit Tasks" (`EditTask`), que no se da como permiso de objeto: se asigna dentro del conjunto de permisos (`userPermissions`) o en el perfil.
  - Estos permisos salen del conjunto `Huellitas_Agente` (PR de seguridad de F1, #14). **En `main`, ese archivo da permiso de objeto para `Contact`, `Account`, `Mascota__c`, `Sede__c`, `MessagingEndUser`, `Cita__c` (leer, crear y editar) y `Task` (leer y crear), y los campos de `Cita__c` editables que se listan arriba; no da `AccountContactRelation` ni el permiso de sistema "Edit Tasks"** (no tiene `userPermissions`). Quien ejecuta confirma en la Org Core cómo los recibe el usuario del agente antes de activar; si faltan, los agrega F1 en `Huellitas_Agente` o se asignan aparte.
- Quien ejecuta confirma que `Huellitas_Agente` está asignado al usuario del agente. Hoy no se puede asignar a un usuario con licencia Einstein Agent, porque esa licencia rechaza `ContactPointTypeConsent` e `Individual`. Ese punto lo resuelve F1 y es un prerrequisito para que el agente use los Flows.
- Prerrequisitos de f2-s5 (urgencias):
  - El PR de f2-s5 (#34) está fusionado y desplegado en la Org Core. Llegan los 3 Flows (inactivos) y el `CustomNotificationType` `Urgencia_Guardia`. Este runbook se ejecuta después de ese despliegue.
  - La cola `Cola_Urgencias_Chapinero` ya está en `main` (PR #23) y admite `Task`. Sus miembros son la guardia de Chapinero (pendiente S-1 de Edgar).
  - Datos de Chapinero en `Sede__c` (no viajan por metadata): `Urgencias_24h__c = true` solo en Chapinero (las demás sedes en `false`) y `Administradora__c` con el usuario de la administradora de Chapinero.
  - Los Flows de urgencias corren en modo sin compartir (`SystemModeWithoutSharing`). En `sdo-f2` la Task la creó el usuario del agente sin permisos extra; quien ejecuta lo confirma en Core con una prueba de preview.

Supuestos de diseño que los Flows no cambian solos:
- Hora de Colombia (UTC-5, sin horario de verano). No manejan festivos.
- El horario de cada sede sale de `Sede__c` (`Hora_Apertura__c`, `Hora_Cierre__c`, `Dias_Abiertos__c`, `Capacidad_Simultanea__c`) y la duración de la cita sale de `Tipo_Cita__mdt`. Hoy solo existe `VACUNA` (30 minutos) y las franjas son de 30 minutos.
- `Cita_Agendar` solo agenda citas de tipo Vacuna. Mover una cita de otro tipo con `Cita_Mover` la convierte en Vacuna.

## Org destino

Org Core (la base). En la SDO `sdo-f2`, los 6 Flows de f2-s1 ya están activos; los de f2-s2 están desplegados pero sin activar (solo existen en estado `Draft`).

## Quién lo ejecuta

Joan o Duván, en la Org Core, justo después de que el release de f2-s1 y el de f2-s2 estén desplegados (`CONTRIBUTING.md` §6, regla 5). Quien lo ejecute anota su nombre y la fecha en "Estado y fecha".

## Qué se activa

La HU de f2-s1 habla de "4 Flows" (los que usa el agente). Son 6: `Cita_HorariosDelDia` es un subflujo que llama `Cita_ConsultarHorariosLibres`, y `Fecha_ObtenerHoy` es un Flow aparte que el agente usa para obtener la fecha de hoy (o hoy más N días, o el próximo día con un nombre dado) en hora de Bogotá, en lugar de calcular fechas por su cuenta. f2-s2 suma 4 Flows nuevos y cambia el contenido de 2 de f2-s1 (ahora validan con `Hogar_ListarPorContacto`). f2-s5 suma 3 Flows nuevos de urgencias 24 horas. f2-s4 suma 4 Flows nuevos de reclamos. En total, el runbook activa 17 Flows de f2 más el Flow global del paso 0 (18 Flows en total).

Orden obligatorio: primero los Flows que otros llaman.

| Orden | Flow (nombre de API) | Historia | Lo llama | Llama a |
|---|---|---|---|---|
| 0 | `Hogar_ListarPorContacto` | global (RB-base-05) | `Mascota_ListarPorContacto`, `Cita_Agendar`, `Cita_ConsultarProximas`, `Cita_Cancelar`, `Cita_Mover` | |
| 1 | `Cita_HorariosDelDia` | f2-s1 | `Cita_ConsultarHorariosLibres` | |
| 2 | `Cita_AsignarColaSede` | f2-s1 | `Cita_Agendar`, `Pendiente_RetomarConversacion` | |
| 3 | `Cita_ConsultarHorariosLibres` | f2-s1 | el agente, `Cita_Mover` | `Cita_HorariosDelDia` |
| 4 | `Fecha_ObtenerHoy` | f2-s1 | el agente | |
| 5 | `Pendiente_RetomarConversacion` | f2-s2 | el agente (también lo reutilizan f2-s3 y f2-s4) | `Cita_AsignarColaSede` |
| 6 | `Mascota_ListarPorContacto` | f2-s1 (versión nueva en f2-s2) | el agente | `Hogar_ListarPorContacto` |
| 7 | `Cita_Agendar` | f2-s1 (versión nueva en f2-s2) | el agente, `Cita_Mover` | `Hogar_ListarPorContacto`, `Cita_AsignarColaSede` |
| 8 | `Cita_ConsultarProximas` | f2-s2 | el agente | `Hogar_ListarPorContacto` |
| 9 | `Cita_Cancelar` | f2-s2 | el agente | `Hogar_ListarPorContacto` |
| 10 | `Cita_Mover` | f2-s2 | el agente (lo reutiliza f3-s1) | `Cita_Agendar`, `Cita_ConsultarHorariosLibres`, `Hogar_ListarPorContacto` |
| 11 | `Sede_ConsultarUrgencias` | f2-s5 | el agente | |
| 12 | `Urgencia_AvisarGuardia` | f2-s5 | el agente | |
| 13 | `Urgencia_AvisarAdministradora` | f2-s5 | record-triggered al crear una Task `Urgencia 24h...` (ruta de 2 minutos) | |
| 14 | `Caso_AsignarColaSede` | f2-s4 | record-triggered antes de guardar un `Case` nuevo con sede | |
| 15 | `Reclamos_CompletarHitoPrimeraRespuesta` | f2-s4 | el hito Primera respuesta del proceso `reclamos_huellitas` | |
| 16 | `Reclamo_AsignarAvisoAdministradora` | f2-s4 | record-triggered antes de guardar una Task `Reclamo por vencer...` o `Reclamo vencido...` | |
| 17 | `Caso_Registrar` | f2-s4 | el agente | |

Cómo leer la tabla:
- `Mascota_ListarPorContacto` (6) y `Cita_Agendar` (7) ya existían en f2-s1; solo cambió su contenido (ahora validan con `Hogar_ListarPorContacto`). Se reactivan **después** de `Hogar_ListarPorContacto`. Si f2-s1 nunca se activó en la Org Core, la primera versión que se activa ya es la nueva; si se activó antes, se activa la versión más reciente de cada uno.
- `Cita_Mover` (10) va al final de citas porque llama a `Cita_Agendar` y a `Cita_ConsultarHorariosLibres`.
- Después de activar los Flows de f2-s5 (11 a 13), el subagente `F2_Urgencias` debe estar publicado en la versión activa del agente (paso manual en Agent Builder/CLI).
- Los Flows de f2-s4 (14 a 17) se activan antes de crear los `Entitlement` de las sedes y de publicar el subagente `Registrar_Reclamo` (RB-f2-reclamos). `Caso_Registrar` crea el caso y `Caso_AsignarColaSede` le pone cola, `Entitlement` y horario en la misma transacción.
- `Contacto_EnviarCodigo` y `Contacto_VerificarCodigo` no se activan aquí: no están en ningún PR. Dependen del paquete `SvcCopilotTmpl` (ver "Pendientes para Core").

## Pasos exactos

1. Setup > Quick Find "Flows" > Flows.
2. Verificar que el paso 0 está hecho: `Hogar_ListarPorContacto` aparece "Active" (RB-base-05).
3. Para cada Flow de la tabla (del 1 al 17), en el orden indicado: abrir el Flow, elegir su versión más reciente y hacer clic en "Activate".
4. Confirmar que en la lista cada Flow aparece con estado "Active". Antes de activarlos aparecen como "Inactive": es como Salesforce muestra el estado `Draft` del XML.

## Resultado esperado y evidencia

Los 18 Flows de la tabla (del 0 al 17) activos, incluido `Hogar_ListarPorContacto`. Evidencia: captura de la lista de Flows y salida de la consulta de verificación, adjuntas en el registro del PR, como en RB-base-03.

## Cómo se verifica

Joan o Duván, con el usuario administrador:

```bash
sf data query --use-tooling-api --query "SELECT Definition.DeveloperName, VersionNumber, Status FROM Flow WHERE Definition.DeveloperName IN ('Hogar_ListarPorContacto','Cita_HorariosDelDia','Cita_AsignarColaSede','Cita_ConsultarHorariosLibres','Fecha_ObtenerHoy','Pendiente_RetomarConversacion','Mascota_ListarPorContacto','Cita_Agendar','Cita_ConsultarProximas','Cita_Cancelar','Cita_Mover','Sede_ConsultarUrgencias','Urgencia_AvisarGuardia','Urgencia_AvisarAdministradora','Caso_AsignarColaSede','Reclamos_CompletarHitoPrimeraRespuesta','Reclamo_AsignarAvisoAdministradora','Caso_Registrar') ORDER BY Definition.DeveloperName, VersionNumber" --target-org <alias-org-core>
```

Cada uno de los 18 Flows debe tener una versión con `Status` = `Active`. Las demás versiones de un Flow pueden salir como `Obsolete` o `Draft`: es normal y no cuenta. En `Mascota_ListarPorContacto` y `Cita_Agendar`, la versión activa debe ser la más reciente (la que llama a `Hogar_ListarPorContacto`).

Datos de Chapinero (f2-s5):

```bash
sf data query --query "SELECT Name, Urgencias_24h__c, Administradora__c FROM Sede__c" --target-org <alias-org-core>
```

Esperado: solo Chapinero con `Urgencias_24h__c = true` y `Administradora__c` lleno.

## Pendientes para Core (antes de fusionar el PR de f2-s2)

Quien administre la Org Core confirma, antes de fusionar el PR de f2-s2:
- Que el PR global (#24) ya está desplegado y `Hogar_ListarPorContacto` y `Contacto_BuscarPorCelular` están activos (RB-base-05).
- Que existe el objeto `MessagingEndUser` (Messaging habilitado).
- Que está activa la opción "Contactos en varias cuentas" (`AccountContactRelation`).
- Que existe el tipo de registro `Hogar` de `Account`.
- Cómo recibe el usuario del agente los permisos de la sección "Prerrequisitos" (`AccountContactRelation` y "Edit Tasks").
- Si `Contacto_EnviarCodigo` y `Contacto_VerificarCodigo` se suben o no. No están en ningún PR: llaman como subflujos a `SvcCopilotTmpl__SendVerificationCode` y `SvcCopilotTmpl__VerifyCode`, del paquete administrado `SvcCopilotTmpl`. Si la Org Core no lo tiene, el despliegue de esos dos Flows falla. Alguien con acceso a la Org Core confirma si el paquete está instalado antes de subirlos; si no lo está, hay que construir un código de verificación propio.

## Cómo se deshace

Se desactivan los Flows en orden inverso (17 a 1): abrir cada Flow y hacer clic en "Deactivate". `Hogar_ListarPorContacto` solo se desactiva si ningún otro Flow activo lo llama. No se borra nada. Mientras estén inactivos, el agente no puede consultar horarios, agendar, listar, cancelar, mover citas ni avisar urgencias. Si se desactiva solo `Urgencia_AvisarAdministradora`, el resto sigue funcionando pero la administradora deja de recibir el aviso de 2 minutos. Si se desactivan los de f2-s4 (14 a 17), el agente no registra reclamos, los casos nuevos no toman cola ni plazo de la sede y los avisos del hito quedan en Automated Process.

## Estado y fecha

- f2-s1 en la SDO `sdo-f2`: los 6 Flows activos.
- f2-s2 en la SDO `sdo-f2`: los 4 Flows nuevos desplegados y probados en Debug con Apex (sin activar); `Cita_Agendar` y `Mascota_ListarPorContacto` con versión nueva sin activar. Sin probar con el agente real.
- f2-s4 en la SDO `sdo-f2`: los 4 Flows activos y probados con el agente real (preview, Testing Center y avisos), el 14-dic-2026.
- Flows globales (PR #24): fusionado el 9-dic-2026 (RB-base-05).
- Org Core: PR de f2-s1 (#20) fusionado el 7-dic-2026. PR de f2-s2 en revisión. Activación en la Org Core:

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
