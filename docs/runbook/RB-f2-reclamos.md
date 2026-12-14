# Paso manual RB-f2-reclamos: dejar listos los reclamos de f2-s4 "Poner un reclamo"

## Id

RB-f2-reclamos. Lleva el frente (f2) y un nombre corto en lugar del número `[nn]` que pide `CONTRIBUTING.md` §6, como RB-f2-flows. Si Joan y Duván asignan otra numeración, solo cambia el nombre del archivo.

## HU

f2-s4 "Poner un reclamo" (`docs/hu/hu_f2_service.md`). Decisiones que lo sustentan: ADR-006 (los reclamos son `Case`, aceptado el 2026-12-14), ADR-022 (la cola de la sede es dueña del registro), ADR-027 (pendientes como Task en la cola, sin Omni-Channel), ADR-033 (organización del agente) y ADR-038 (el agente pregunta la sede cuando no la sabe).

Viaja en el PR `[f2-s4] Poner un reclamo` (rama `feat/agent/f2-s4-poner-reclamo`).

## Qué viaja por metadata y qué no

Por metadata (el pipeline lo despliega):
- Hito `Primera respuesta` (`milestoneTypes/`).
- Proceso de derechos `reclamos_huellitas` (`entitlementProcesses/`): hito de 720 minutos hábiles (12 horas, 1 día hábil por S-4), aviso 120 minutos antes y aviso al vencer, y el Flow `Reclamos_CompletarHitoPrimeraRespuesta` como criterio de cumplimiento.
- Las 2 tareas de aviso del hito: `Case.Reclamo_Por_Vencer` y `Case.Reclamo_Vencido` (`workflows/Case.workflow-meta.xml`).
- Los 4 Flows (en `Draft`): `Caso_Registrar`, `Caso_AsignarColaSede`, `Reclamos_CompletarHitoPrimeraRespuesta` y `Reclamo_AsignarAvisoAdministradora`.
- El subagente `Registrar_Reclamo` dentro de `Agente_F2_Atencion`, los permisos nuevos de `Huellitas_F2_Agente`, los valores de origen WhatsApp y Chat web (`CaseOrigin` y el tipo de registro `Reclamo`) y la prueba `specs/f2/F2_S4_Registrar_Reclamo.yaml`.

A mano (este runbook):
- Horarios hábiles de las 6 sedes y festivos.
- Cuenta interna y los 6 `Entitlement` (uno por sede).
- Datos de `Sede__c`: `Horario_Habil__c` y `Administradora__c`.
- Personas en las colas y permisos de las administradoras.
- Activar los Flows (RB-f2-flows, filas 14 a 17).
- Publicar y activar el agente, y crear la prueba de Testing Center.

## ¿Por qué no viaja por metadata?

- **Horarios y festivos:** `BusinessHoursSettings` exige que el archivo traiga el horario por defecto de la org. Un archivo solo con los 6 horarios de Huellitas y el festivo falla con "Must have at least one default business hours" (probado con `--dry-run` en `sdo-f2` el 2026-12-14). El horario por defecto de cada org es distinto, así que no se sube. [BusinessHoursSettings (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_businesshourssettings.htm).
- **Cuenta interna y `Entitlement`:** son registros, no metadata. [Entitlement (Object Reference)](https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/sforce_api_objects_entitlement.htm).
- **`Sede__c.Horario_Habil__c` y `Sede__c.Administradora__c`:** son datos de cada sede y guardan Ids propios de cada org.
- **Personas en las colas y asignación de permisos:** son datos de usuarios (`GroupMember`, `PermissionSetAssignment`).
- **Activar Flows, publicar y activar el agente:** el pipeline despliega los Flows inactivos y el bundle del agente sin publicar (RB-f2-flows, RB-global-01).

## Prerrequisitos

- El release de f2-s4 está desplegado en la Org Core.
- Entitlement Management activo. Viaja en `settings/Entitlement.settings-meta.xml` (ya en `main`); aquí solo se verifica. Sin él, el despliegue del hito y del proceso falla.
- Ya existen en la Org Core: el tipo de registro `Reclamo` de `Case`, los campos `Case.Sede__c`, `Case.Mascota__c` y `Asset.Mascota__c`, los estados (Nuevo, En curso, Esperando cliente, Cerrado) y motivos (Cobro del plan, Pedido de la tienda online, Otro) del caso, las colas de sede para `Case` y `Task` y las reglas de compartición de `Case` por cola (base-seg-01).
- RB-f2-flows hecho hasta la fila 13 y RB-global-01 vigente (orden de publicación cuando Global está activo).
- Quien ejecuta tiene "Customize Application", "Manage Entitlements" y "Manage Flow".
- **`CaseOrigin`:** el archivo deja solo WhatsApp y Chat web, con la misma convención de `CaseStatus` y `CaseReason`. Edgar confirma antes de fusionar que la Org Core no usa otros valores de origen; si los usa, se agregan al archivo antes del merge.
- **Dueño del caso:** en `sdo-f2`, el Flow de demo `SDO_Service_Case_Creation` cambiaba el dueño de todo caso nuevo a la cola "General" y se desactivó allá. Quien ejecuta confirma que en la Org Core ningún Flow, regla de asignación ni Omni-Channel cambia el dueño de un caso Reclamo después de crearlo. Si algo lo cambia, la administradora deja de ver el caso.

## Org destino

Org Core (la base). En `sdo-f2` todo está hecho y probado (ver "Estado y fecha").

## Quién lo ejecuta

Edgar, Joan o Duván, en la Org Core, justo después del release de f2-s4 (`CONTRIBUTING.md` §6, regla 5). Anota su nombre y la fecha en "Estado y fecha".

## Pasos exactos

1. **Entitlement Management.** Setup > Entitlement Settings: "Enable Entitlement Management" marcado. Si no lo está, se marca y se guarda.
2. **Horarios hábiles.** Setup > Business Hours > New, 6 veces, sin tocar el horario por defecto de la org:

   | Nombre | Zona horaria | Lunes a sábado | Domingo |
   |---|---|---|---|
   | Huellitas Chapinero | (GMT-05:00) Colombia Time (America/Bogota) | 7:00 a. m. a 7:00 p. m. | Sin horario (cerrado) |
   | Huellitas Chía | igual | igual | igual |
   | Huellitas Laureles | igual | igual | igual |
   | Huellitas Envigado | igual | igual | igual |
   | Huellitas San Fernando | igual | igual | igual |
   | Huellitas Cabecera | igual | igual | igual |

   Todos con "Active" marcado y "Use these business hours as the default" sin marcar.
3. **Festivos.** Setup > Holidays > New: "Independencia de Cartagena (CO 2026)", fecha 16/11/2026, todo el día, no recurrente. En "Business Hours" se le agregan los 6 horarios del paso 2. Los festivos que faltan (ver "Pendientes") se cargan igual. No se asocia ningún festivo de otro país (por ejemplo Thanksgiving) a los horarios de Huellitas.
4. **Datos de las sedes.** En cada `Sede__c`, `Horario_Habil__c` = el horario del paso 2 con su nombre y `Administradora__c` = la usuaria administradora de esa sede (Laureles: Sonia Arango o quien Edgar defina).
5. **Cuenta interna.** Crear la cuenta `Huellitas (interna)` (tipo de registro de cuenta de empresa, no `Hogar`). Agrupa los `Entitlement` de las sedes.
6. **Entitlements.** Crear 6 `Entitlement`, uno por sede:

   | Nombre | Cuenta | Horario | Proceso | Fecha de inicio |
   |---|---|---|---|---|
   | Plazo Reclamos Chapinero | Huellitas (interna) | Huellitas Chapinero | Reclamos_Huellitas | 2026-01-01 |
   | Plazo Reclamos Chia | igual | Huellitas Chía | igual | igual |
   | Plazo Reclamos Laureles | igual | Huellitas Laureles | igual | igual |
   | Plazo Reclamos Envigado | igual | Huellitas Envigado | igual | igual |
   | Plazo Reclamos San Fernando | igual | Huellitas San Fernando | igual | igual |
   | Plazo Reclamos Cabecera | igual | Huellitas Cabecera | igual | igual |

   El nombre debe empezar por "Plazo Reclamos": `Caso_AsignarColaSede` busca el `Entitlement` activo con ese prefijo y el mismo horario de la sede.
7. **Hito y su Flow.** Setup > Entitlement Processes > Reclamos_Huellitas > hito "Primera respuesta": "Completion Criteria" debe mostrar "Reclamos - Completar hito primera respuesta". Viaja en el proceso. Si no aparece, en el hito: "Add Actions" > "New Flow", poner la condición `Case.Status` igual a `En curso`, guardar el Flow con el nombre `Reclamos_CompletarHitoPrimeraRespuesta` y activarlo.
8. **Colas y permisos.** Cada administradora es miembro del grupo `Grupo_Sede_*` de su cola (Laureles: `Grupo_Sede_Medellin`) y tiene asignado `Huellitas_Administradora`. El usuario del agente sigue en las 6 colas (RB-base-04).
9. **Activar los Flows.** RB-f2-flows, filas 14 a 17, en ese orden.
10. **Publicar y activar el agente.** Si `Agente_Global_Huellitas` está activo, primero se desactiva (RB-global-01 §5). Luego:

    ```bash
    sf agent validate authoring-bundle --api-name Agente_F2_Atencion -o <alias-org-core>
    sf agent publish authoring-bundle --api-name Agente_F2_Atencion --skip-retrieve -o <alias-org-core>
    sf agent activate --api-name Agente_F2_Atencion --version <N> -o <alias-org-core>
    ```

    `<N>` es la versión nueva que crea `publish` (la más alta en `BotVersion`). Si Global estaba activo, se publica y activa Global después.
11. **Prueba de Testing Center.** En `specs/f2/F2_S4_Registrar_Reclamo.yaml`, cambiar los 3 valores de `ContactoVerificadoId` por los Id de contactos QA de la Org Core equivalentes (uno con una cita atendida en Laureles y un plan; otro con dos planes y sin citas atendidas; otro sin citas atendidas). Luego:

    ```bash
    sf agent test create --spec specs/f2/F2_S4_Registrar_Reclamo.yaml --api-name F2_S4_Registrar_Reclamo -o <alias-org-core>
    sf agent test run --api-name F2_S4_Registrar_Reclamo --wait 20 -o <alias-org-core>
    ```

    Los casos 1 y 4 crean casos reales: se borran después de revisar el resultado.

## Resultado esperado y evidencia

- Un mensaje de reclamo por WhatsApp o por el chat crea un caso Reclamo con contacto, hogar, sede, origen, motivo y el texto del cliente. Queda en la cola de la sede, con el `Entitlement` y el horario de la sede y el hito "Primera respuesta" a 12 horas hábiles.
- El agente responde «Registré tu reclamo. Tu número de seguimiento es {número}. Una persona de la sede {sede} te va a responder antes de {fecha y hora}.»
- La administradora de la sede ve los casos de su cola y no los de otras sedes; recibe la tarea "Reclamo por vencer" 2 horas hábiles antes del plazo y "Reclamo vencido" al vencer, salvo que el caso pase antes a En curso.
- La prueba `F2_S4_Registrar_Reclamo` pasa sus 15 evaluaciones.

Evidencia: salida de las consultas de "Cómo se verifica" y del `sf agent test run`, adjuntas al PR.

## Cómo se verifica

```bash
sf data query --query "SELECT Name, BusinessHours.Name, SlaProcess.Name, Status FROM Entitlement WHERE Name LIKE 'Plazo Reclamos%'" --target-org <alias-org-core>
sf data query --query "SELECT Name, Horario_Habil__r.Name, Administradora__r.Name FROM Sede__c" --target-org <alias-org-core>
sf data query --query "SELECT Name, ActivityDate FROM Holiday ORDER BY ActivityDate" --target-org <alias-org-core>
```

Esperado: 6 `Entitlement` activos, cada uno con su horario y el proceso Reclamos_Huellitas; cada sede con su horario y su administradora; los festivos de Colombia cargados.

Prueba de punta a punta, con un contacto QA que tenga una cita atendida (preview del agente activo):

```bash
sf agent preview --api-name Agente_F2_Atencion -o <alias-org-core>
```

Escribir «Me cobraron dos veces la mensualidad del plan» y revisar el caso:

```bash
sf data query --query "SELECT CaseNumber, Owner.Name, Entitlement.Name, BusinessHours.Name, Asset.Name, Origin, Reason, (SELECT TargetDate FROM CaseMilestones) FROM Case WHERE RecordType.DeveloperName = 'Reclamo' ORDER BY CreatedDate DESC LIMIT 1" --target-org <alias-org-core>
```

Esperado: dueño la cola de la sede, `Entitlement` "Plazo Reclamos {sede}", horario "Huellitas {sede}" y `TargetDate` 12 horas hábiles después de la creación.

## Cómo se deshace

1. Activar la versión anterior de `Agente_F2_Atencion` (`sf agent activate --version <N-1>`), respetando el orden de RB-global-01 si Global está activo.
2. Desactivar los Flows de f2-s4 (RB-f2-flows, filas 17 a 14).
3. Poner los 6 `Entitlement` en una fecha de fin pasada (quedan inactivos) para que los casos nuevos no tomen plazo. No se borran mientras haya casos que los usen.
4. Los horarios, el festivo y la cuenta interna se pueden dejar: sin `Entitlement` activo no tienen efecto.

## Pendientes

- Festivos de Colombia que faltan: 2 de noviembre de 2026 (Todos los Santos), 25 de diciembre de 2026 (Navidad) y 1 de enero de 2027 (Año Nuevo). Los confirma Edgar (S-4) y se cargan como en el paso 3.
- S-1 a S-8 de la HU siguen como supuestos hasta que los confirmen Juan Palma y Edgar.

## Estado y fecha

- `sdo-f2` (2026-12-14): horarios, festivo de Cartagena, cuenta interna, 6 `Entitlement`, proceso, hito enlazado a su Flow, los 4 Flows activos, agente `Agente_F2_Atencion` versión 16 activa (incluye el cambio del #40 en `F2_Citas`) y prueba `F2_S4_Registrar_Reclamo` 15 de 15. `SDO_Service_Case_Creation` (Flow de demo) desactivado allá.
- Org Core:

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
