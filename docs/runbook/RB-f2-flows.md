# Paso manual RB-f2-flows: activar los Flows de f2-s1 "Pedir una cita"

## Id

RB-f2-flows. Lleva el frente (f2) y un nombre corto en lugar del número `[nn]` que pide `CONTRIBUTING.md` §6. La HU (`docs/hu/hu_f2_service.md`, líneas 128, 239, 462 y 574) lo llama "RB-base-flows"; la HU (línea 768) dice que Joan y Duván asignan la numeración final, así que si la cambian, solo cambia el nombre del archivo.

## HU

f2-s1 "Pedir una cita". Decisiones de arquitectura que lo sustentan: ADR-005 (las franjas libres se calculan), ADR-022 (las citas son de la cola de la sede) y ADR-036 (agendar crea la cita solo cuando la clienta elige la franja).

Los Flows viajan en el PR `[f2-s1] Pedir una cita`. Este paso solo los activa.

Es el runbook común para activar los Flows del frente 2: la HU lo cita también en f2-s2, f2-s4 y f2-s5. Este PR solo activa los 6 Flows de f2-s1; los PR de esas historias agregan sus Flows a la tabla de abajo.

## ¿Por qué no viaja por metadata?

Los 6 Flows sí se despliegan por metadata, pero deben llegar inactivos (`<status>Draft</status>` en el XML) para que nadie ejecute un Flow a medias en la Org Core, por ejemplo antes de que existan las colas de las sedes. Activarlos es un paso manual: el pipeline no lo hace. Además, un Flow solo puede ser acción de Agentforce cuando está activo.
- [Flow (Metadata API): campo `status`](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_visual_workflow.htm)

## Prerrequisitos

- Quien ejecuta tiene el permiso "Manage Flow".
- Se ejecuta después de RB-base-03 (las sedes y su campo `Cola__c`).
- El PR `[f2-s1] Pedir una cita` está fusionado y desplegado en la Org Core. Llegan: los 6 Flows (inactivos), `Tipo_Cita__mdt` con su campo `Duracion_Minutos__c` y el registro `Tipo_Cita.VACUNA` (30 minutos). El registro `VACUNA` sí viaja por metadata (`customMetadata/Tipo_Cita.VACUNA.md-meta.xml`).
- Existen las colas de las sedes (por ejemplo `Cola_Chia`) y cada sede tiene su nombre en `Sede__c.Cola__c`. Las colas llegan por el PR de seguridad.
- El usuario con el que corren los Flows (el del agente) puede leer `Account`, `Contact`, `Mascota__c` y `Sede__c`, y leer y crear `Cita__c`. Sin eso, los Flows fallan en `Buscar_contacto`. El conjunto de permisos `Huellitas_Agente` del PR de seguridad da estos permisos de objeto. Además, `Cita_Agendar` escribe los campos `Contacto__c` y `Tipo__c` de la cita, así que ese conjunto debe dar edición sobre ellos. Sin eso el Flow no puede crear la cita (probado en `sdo-f2`). Ese cambio viajó en un PR aparte (#21, rama `fix/permission-set/f2-agente-crear-cita`), ya fusionado en `main`; quien ejecuta confirma que esté desplegado en la Org Core antes de activar los Flows.
- Quien ejecuta confirma que `Huellitas_Agente` está asignado al usuario del agente. Hoy no se puede asignar a un usuario con licencia Einstein Agent, porque esa licencia rechaza `ContactPointTypeConsent` e `Individual`. Ese punto lo resuelve F1 y es un prerrequisito para que el agente use los Flows.

Supuestos de diseño que los Flows no cambian solos:
- Hora de Colombia (UTC-5, sin horario de verano). No manejan festivos.
- El horario de cada sede sale de `Sede__c` (`Hora_Apertura__c`, `Hora_Cierre__c`, `Dias_Abiertos__c`, `Capacidad_Simultanea__c`) y la duración de la cita sale de `Tipo_Cita__mdt`. Hoy solo existe `VACUNA` (30 minutos) y las franjas son de 30 minutos.

## Org destino

Org Core (la base). En la SDO `sdo-f2` ya están activos.

## Quién lo ejecuta

Joan o Duván, en la Org Core, justo después de que el release de f2-s1 esté desplegado (`CONTRIBUTING.md` §6, regla 5). Quien lo ejecute anota su nombre y la fecha en "Estado y fecha".

## Qué se activa

La HU habla de "4 Flows" (los que usa el agente). Son 6: `Cita_HorariosDelDia` es un subflujo que llama `Cita_ConsultarHorariosLibres`, y `Fecha_ObtenerHoy` es un Flow aparte que el agente usa para obtener la fecha de hoy (o hoy más N días, o el próximo día con un nombre dado) en hora de Bogotá, en lugar de calcular fechas por su cuenta; ningún otro Flow lo llama. Orden obligatorio: primero los Flows que otros llaman.

| Orden | Flow (nombre de API) | Lo llama |
|---|---|---|
| 1 | `Cita_HorariosDelDia` | `Cita_ConsultarHorariosLibres` |
| 2 | `Cita_AsignarColaSede` | `Cita_Agendar` |
| 3 | `Cita_ConsultarHorariosLibres` | el agente |
| 4 | `Fecha_ObtenerHoy` | el agente |
| 5 | `Mascota_ListarPorContacto` | el agente |
| 6 | `Cita_Agendar` | el agente |

## Pasos exactos

1. Setup > Quick Find "Flows" > Flows.
2. Para cada Flow de la tabla, en el orden indicado: abrir el Flow, elegir su versión más reciente y hacer clic en "Activate".
3. Confirmar que en la lista cada Flow aparece con estado "Active". Antes de activarlos aparecen como "Inactive": es como Salesforce muestra el estado `Draft` del XML.

## Resultado esperado y evidencia

Los 6 Flows activos. Evidencia: captura de la lista de Flows y salida de la consulta de verificación, adjuntas en el registro del PR, como en RB-base-03.

## Cómo se verifica

Joan o Duván, con el usuario administrador:

```bash
sf data query --use-tooling-api --query "SELECT Definition.DeveloperName, VersionNumber, Status FROM Flow WHERE Definition.DeveloperName IN ('Cita_HorariosDelDia','Cita_AsignarColaSede','Cita_ConsultarHorariosLibres','Fecha_ObtenerHoy','Mascota_ListarPorContacto','Cita_Agendar') ORDER BY Definition.DeveloperName, VersionNumber" --target-org <alias-org-core>
```

Cada uno de los 6 Flows debe tener una versión con `Status` = `Active`. Las demás versiones de un Flow pueden salir como `Obsolete` o `Draft`: es normal y no cuenta.

## Cómo se deshace

Se desactivan los Flows en orden inverso (6 a 1): abrir cada Flow y hacer clic en "Deactivate". No se borra nada. Mientras estén inactivos, el agente no puede consultar horarios ni agendar citas.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
