# Paso manual RB-f2-agente: publicar Agente_F2_Atencion en la Org Core

## Id

RB-f2-agente

## HU

f2-s2 "Mover o cancelar una cita" (`docs/hu/hu_f2_service.md`, sección f2-s2). Agente `Agente_F2_Atencion` con el subagente `F2_Citas`: pedir, ver, mover y cancelar citas de vacunación. Usa los Flows `Cita_Agendar`, `Cita_ConsultarHorariosLibres`, `Cita_ConsultarProximas`, `Cita_Mover`, `Cita_Cancelar`, `Pendiente_RetomarConversacion`, `Mascota_ListarPorContacto`, `Fecha_ObtenerHoy`, `Cita_HorariosDelDia` y `Cita_AsignarColaSede`.

## ¿Por qué no viaja por metadata?

1. El agente viaja como `AiAuthoringBundle` (`Agente_F2_Atencion.agent`). Desplegar el bundle no crea el agente: hay que **publicarlo** y **activarlo**. Al publicar, Salesforce genera el `Bot`, el `BotVersion` y el `GenAiPlannerBundle`, con Ids propios de cada org; por eso esos componentes no van en el repositorio.
2. El usuario del agente es un registro de `User`, es decir, datos.
3. La prueba del agente (`AiEvaluationDefinition`) no se puede desplegar antes de publicar. Por eso va como especificación en `specs/f2/F2_S2_Gestionar_Cita.yaml` y se crea en el paso 5.

## Prerrequisitos

- PR de los Flows de f2-s2 (`feat/flow/f2-s2-normalizar-flows`) fusionado y desplegado en la Org Core. Sin esos Flows, el agente no tiene acciones que funcionen.
- Los Flows `Cita_Mover`, `Cita_Cancelar`, `Cita_ConsultarProximas`, `Pendiente_RetomarConversacion` y `Mascota_ListarPorContacto` están **activos** en la Org Core.
- La Org Core tiene Agentforce habilitado y una licencia de usuario Einstein Agent disponible (perfil "Einstein Agent User").
- Existe el permission set estándar `AgentforceServiceAgentUser`.
- Quien ejecuta es administrador y tiene Salesforce CLI conectado a la Org Core.
- Las sedes y las colas (`Cola_Chia`, etc.) existen en la Org Core, y el usuario del agente es miembro de las colas de sede (`Grupo_Sede_*`).

## Org destino

Org Core (la base). Las pruebas de la SDO del frente 2 (`sdo-f2`) no sustituyen este paso.

## Quién lo ejecuta

Joan, Duván o John, después de los prerrequisitos.

## Permisos que necesita el usuario del agente para crear tareas

`Pendiente_RetomarConversacion` crea una Task en la cola de la sede. El usuario del agente necesita dos permisos de usuario:

| Permiso | Campo de API | Por qué |
|---|---|---|
| Editar tareas | `PermissionsEditTask` | Crear la Task. |
| Acceso a actividades | `PermissionsActivitiesAccess` | Sin este permiso la creación falla con `FLOW_ELEMENT_FAULT` en `Crear_pendiente`. |

Prueba hecha en `sdo-f2` con el permission set temporal `QA_F2_Agente_Real_Sin_CPTC` y el usuario del agente de la SDO:

- Con "Editar tareas" y sin "Acceso a actividades": `Crear_pendiente` cae en la ruta de falla.
- Con los dos permisos: se crea la Task en `Cola_Chia` y el agente responde que el caso quedó registrado.

**Pendiente:** `Huellitas_Agente` (repo, `force-app/main/default/permissionsets/`) hoy tiene los dos permisos en `false`. No se ha probado con ese permission set. Antes de publicar en Core hay que dar los dos permisos y repetir la prueba.

**Riesgo para Core:** el RB-f1-02 dice que el permiso `Huellitas_Agente` no se puede asignar a la licencia Einstein Agent (rechaza `ContactPointTypeConsent`). Hay que decidir qué permission set lleva el usuario del agente de F2 en Core antes del paso 2.

## Pasos exactos

1. Crear el usuario del agente en Setup > Users > New User:

   | Campo | Valor |
   |---|---|
   | First Name / Last Name | Huellitas / Agente F2 Atencion |
   | Username | `agente.f2.atencion@huellitas-core.test` |
   | Email | correo del equipo (ej. `jpastor@salesforce.com` o correo de servicio) |
   | Alias | `agf2` |
   | User License / Profile | Einstein Agent / Einstein Agent User |
   | Time Zone | (GMT-05:00) Colombia Time (`America/Bogota`) |
   | Locale | Spanish (Colombia) (`es_CO`) |
   | Language | Spanish (`es`) |

   El script del agente usa ese username en `default_agent_user`. Si la Org Core usa otro, se cambia esa línea del `.agent` en un PR antes del paso 3.

   **Alternativa por CLI** (mismo resultado que Setup):

   ```bash
   # 1. Buscar el ProfileId de Einstein Agent User
   sf data query -o <alias-org-core> -q "SELECT Id FROM Profile WHERE Name = 'Einstein Agent User'"

   # 2. Crear el usuario (reemplazar <profile-id> y <email>)
   sf data create record -o <alias-org-core> -s User -v "FirstName=Huellitas LastName='Agente F2 Atencion' Username=agente.f2.atencion@huellitas-core.test Email=<email> Alias=agf2 ProfileId=<profile-id> TimeZoneSidKey=America/Bogota LocaleSidKey=es_CO EmailEncodingKey=UTF-8 LanguageLocaleKey=es"
   ```

2. Asignar Permission Sets y grupos al usuario del agente:

   | Qué asignar | Tipo | Por qué |
   |---|---|---|
   | `AgentforceServiceAgentUser` | Permission Set estándar | Requerido por la plataforma para operar como agente de servicio. |
   | Permission set de F2 (ver nota abajo) | Permission Set | Acceso a `Cita__c`, `Mascota__c`, `Sede__c`, `Contact`, `Account` y los permisos de usuario `PermissionsEditTask` (Editar tareas) y `PermissionsActivitiesAccess` (Acceso a actividades) para `Pendiente_RetomarConversacion`. |
   | Los 6 `Grupo_Sede_*` | Public Groups | Necesarios para leer y actualizar citas asignadas a las colas de sede (`Cola_Chia`, `Cola_Chapinero`, etc.). |

   **Nota sobre `Huellitas_Agente`:** según `RB-f1-02`, la licencia Einstein Agent rechaza `Huellitas_Agente` porque incluye `ContactPointTypeConsent`. Usar o crear un permission set para el usuario del agente de F2 sin `ContactPointTypeConsent`, con los objetos de F2 y los dos permisos de Task (`PermissionsEditTask` y `PermissionsActivitiesAccess`).

   **Alternativa por CLI** para asignar los permission sets:

   ```bash
   sf org assign permset -o <alias-org-core> --name AgentforceServiceAgentUser --on-behalf-of agente.f2.atencion@huellitas-core.test
   sf org assign permset -o <alias-org-core> --name <permset-f2> --on-behalf-of agente.f2.atencion@huellitas-core.test
   ```

3. Publicar el agente:

   ```bash
   sf agent publish authoring-bundle --api-name Agente_F2_Atencion --target-org <alias-org-core>
   ```

   O en la interfaz: Agentforce Builder > abrir "Agente F2 Atencion" > Publish.

4. Activar el agente:

   ```bash
   sf agent activate --api-name Agente_F2_Atencion --target-org <alias-org-core>
   ```

5. Crear y correr la prueba del agente:

   ```bash
   sf agent test create --spec specs/f2/F2_S2_Gestionar_Cita.yaml --api-name F2_S2_Gestionar_Cita --target-org <alias-org-core>
   sf agent test run --api-name F2_S2_Gestionar_Cita --wait 10 --result-format human --target-org <alias-org-core>
   ```

## Limitaciones conocidas

- **Chat web:** `ClienteVerificado` solo se vuelve verdadero por WhatsApp con `ContactId`. En el chat web, `Cita_Mover` y `Cita_Cancelar` quedan no disponibles hasta que exista la verificación de identidad (fuera de alcance de este paso). El agente lo dice y deriva a `Pendiente_RetomarConversacion` solo si tiene sede.
- **Datos de prueba:** las citas semilla de RB-f2-02 (5-dic-2026) ya pasaron. Hay que crear citas con fechas futuras antes de correr la prueba.
- **Descripción del agente:** la descripción de `config` menciona registrar reclamos y dar número de seguimiento, pero el agente no tiene acción para eso. Revisar antes de publicar.

## Resultado esperado y evidencia

- El agente "Agente F2 Atencion" aparece activo en Setup > Agentforce Agents, con el subagente `F2_Citas` y las acciones listadas arriba.
- Mover una cita de WhatsApp crea una cita nueva con número nuevo y deja la anterior como Cancelada con motivo Movida.
- Cancelar una cita de WhatsApp la deja Cancelada con motivo Cancelada por la clienta, y el horario vuelve a salir libre.
- Captura del agente activo y salida de la prueba en el registro del PR.

## Cómo se verifica

En Agentforce Builder > Preview, con las acciones reales (no simuladas):

- «Quiero mover mi cita de mañana»: pide confirmación antes de mover.
- «Quiero cancelar mi cita» con una persona sin citas: dice que no encuentra una cita y deja un pendiente en la cola de la sede (el agente pregunta la sede antes).
- «Quiero mover mi cita para el domingo»: dice el horario de atención y ofrece el sábado anterior y el lunes siguiente.
- Mover a una hora ocupada: «No hay espacio ese día, ¿otro día?».

## Cómo se deshace

```bash
sf agent deactivate --api-name Agente_F2_Atencion --target-org <alias-org-core>
```

Desactivar el agente no borra nada. El usuario del agente se puede desactivar en Setup > Users.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
