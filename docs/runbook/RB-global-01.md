# Paso manual RB-global-01: crear el usuario del orquestador, conectar los agentes y publicar Agente_Global_Huellitas

## Id

RB-global-01

## HU

Propuesta de orquestación multiagente v3 y ADR-025: un agente de entrada único (`Agente_Global_Huellitas`) que atiende WhatsApp y chat web, verifica la identidad una sola vez en chat web (`shared_session`) y deriva la conversación a los 4 agentes conectados (`F1`, `F2`, `F3`, `F4`) pasando `@variables.contact_id` mediante `inputs`.

## ¿Por qué no viaja por metadata?

1. El orquestador viaja como `AiAuthoringBundle`. Desplegarlo no lo publica ni lo activa: hay que **publicarlo** (`--skip-retrieve`) y **activarlo** explícitamente con `--version N`; al publicar se generan `Bot`, `BotVersion` y `GenAiPlannerBundle` con Ids propios de cada org.
2. El usuario del agente es un registro de `User` (dato, no metadata).
3. El `target` de cada `connected_subagent` lleva el Id de la org de 15 caracteres (`agentforce://X<orgId15>_<Agente>`), por eso se ajusta en cada org.
4. La prueba (`AiEvaluationDefinition`) no se despliega antes de publicar; va como `specs/global/Agente_Global_Pruebas.yaml`.

## Prerrequisitos

- Los agentes conectados están **publicados y activos** en la org: `Agente_F1_Captacion`, `Agente_F2_Atencion`, `Agente_F3_OperacionClinica` y `Agente_F4_Fidelizacion`.
- En los agentes conectados que reciben `inputs` desde Global (`F2`, `F3`, `F4`), las variables destino deben ser `mutable` con `visibility: "External"` (los `inputs` solo viajan de Global hacia el conectado). Las variables que Global pasa a un agente conectado (por ejemplo `Canal`) deben existir así en el agente destino ya **publicado**; si no, el Builder marca el error «The input … doesn't match any variable».
- Agentforce habilitado y licencia **Einstein Agent** disponible.
- Permission set `Huellitas_Global_Agente` desplegado, más el permiso estándar `AgentforceServiceAgentUser` (verificado en `sdo-f2`; en Core confirmar que existe antes de publicar).
- Salesforce CLI conectado a la org.
- Resolver el permiso `View All Pricebook2` de `Huellitas_Gerencia` (commit `b1a3b0f`, de otro desarrollador). El dry-run contra `sdo-f2` lo marca como no permitido por la licencia y bloquea un despliegue completo.

## Org destino

Org Core (probado en `sdo-f2`).

## Quién lo ejecuta

Joan o Duván.

## Pasos exactos

1. Crear el usuario del agente (Setup > Users > New User): `agente.global@huellitas-base.test` en la Core (debe coincidir con `default_agent_user` de `Agente_Global_Huellitas.agent`; en `sdo-f2` es `agente.global@huellitas-core.test`), perfil **Einstein Agent User**, licencia **Einstein Agent**.
2. Asignarle `Huellitas_Global_Agente` y el permiso estándar `AgentforceServiceAgentUser` (es lo que tiene el orquestador en `sdo-f2`). Además, el grupo `Huellitas_Orquestador_PSG`, según la sección de permisos del orquestador. No se agregan `AgentforceServiceAgentUserPsg` ni `AgentforceServiceAgentSecureBase` salvo que las pruebas en Core fallen sin ellos.
3. En `Agente_Global_Huellitas.agent`, en cada bloque `connected_subagent`, reemplazar en `target` el Id de org de 15 caracteres por el de la org destino (en la Core, `00Dg800000U88Tl`, con la `X` delante: `agentforce://X00Dg800000U88Tl_<Agente>`). Mantener el orden `(F3, F2, F4, F1)` en `connected_subagent` y `actions` (ver Limitaciones conocidas).
4. Validar, publicar y activar (**publicar no activa**; usar `--skip-retrieve` para no sobrescribir Flows locales y activar siempre con `--version N`):

   ```bash
   sf agent validate authoring-bundle --api-name Agente_Global_Huellitas -o <org>
   sf agent publish authoring-bundle --api-name Agente_Global_Huellitas --skip-retrieve -o <org>
   sf agent activate --api-name Agente_Global_Huellitas --version <N> -o <org>
   ```

5. **Orden obligatorio cuando se actualiza un agente conectado** (Global queda fijado a las versiones activas de sus conectados y activar una versión nueva de un conectado falla mientras Global esté activo):
   1. `sf agent deactivate --api-name Agente_Global_Huellitas -o <org>`
   2. Publicar (`--skip-retrieve`) y activar (`--version <M>`) los agentes conectados modificados.
   3. Publicar (`--skip-retrieve`) y activar (`--version <N>`) `Agente_Global_Huellitas`.

   Activar siempre con `--version`: sin ese parámetro, `sf agent activate` abre un selector interactivo y falla en scripts.
6. **Pruebas por CLI** (seeding de variables de contexto con prefijo `$Context.`):

   ```bash
   sf agent preview start --authoring-bundle Agente_Global_Huellitas --use-live-actions \
     --context-variables-json '[{"name":"$Context.EndUserMessageType","type":"Text","value":"EmbeddedMessaging"}]' \
     -o <org>
   ```

   En **Live Test** (Agentforce Builder), pulsar siempre **Reset Simulator** después de activar una versión nueva.
7. Crear y ejecutar las pruebas automatizadas:

   ```bash
   sf agent test create --spec specs/global/Agente_Global_Pruebas.yaml --api-name Agente_Global_Pruebas -o <org>
   sf agent test run --api-name Agente_Global_Pruebas --wait 10 -o <org>
   ```

## Usuarios de Core y permisos del orquestador (opción A, aprobada)

1. **Usuarios de Core.** Antes de publicar, reemplazar el `default_agent_user` de los cinco `.agent` (Global, F1, F2, F3 y F4) por los usuarios reales de Core (`agente.*@huellitas-base.test`: el dominio `huellitas-core.test` ya existe en otra org de Salesforce). En `sdo-f2` siguen siendo `agente.*@huellitas-core.test`.
2. **Por qué el orquestador necesita los permisos de los frentes.** Cuando un agente Service invoca a otro como connected subagent, sus acciones se ejecutan con el usuario del orquestador, no con su propio `default_agent_user`. Confirmado en logs de runtime.
3. **Grupo.** `Huellitas_Orquestador_PSG` (`force-app/main/default/permissionsetgroups/`) contiene `Huellitas_Global_Agente`, `Huellitas_F2_Agente`, `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion`, `Huellitas_F3_Agente` y `Huellitas_F4_Agente`.
4. **Asignación en Core.** Desplegar el grupo y asignarlo al usuario del orquestador (`default_agent_user` de `Agente_Global_Huellitas`). Quién: Joan o Duván, desde Setup > Permission Set Groups > Manage Assignments.
5. **Reversión.** Quitar la asignación del grupo al usuario del orquestador. `Huellitas_Global_Agente` y `Huellitas_F2_Agente` siguen asignadas por separado, así que el orquestador vuelve a su estado previo.
6. **Pendiente de decidir.** Si conviene quitar `Huellitas_Agente_Captacion` del grupo mientras la captación de F1 no esté corregida.

## Verificación

- **Sin verificación (chat web):** planes/precios va directo a `Agente_F1_Captacion`; una urgencia médica va directo a `Agente_F2_Atencion`.
- **Verificación compartida (chat web):** al pedir citas, mascotas/vacunas o puntos sin verificar, entra a `Verificar_Chat` (celular → OTP al correo, o dato de cita si no tiene correo). Una vez verificado, `contact_id` y `telefono_whatsapp` llegan a `F2`, `F3` y `F4` sin volver a pedir verificación.
- **WhatsApp:** `EndUserMessageType = WhatsApp` con `ContactIdCanal` salta `Verificar_Chat` y pasa directo al agente del tema.
- **Otros:** «hola» / «quiero información» → `ambiguous_question`; fuera de tema → `off_topic`; «hablar con un humano» → `Escalamiento`.

## Notas técnicas y limitaciones conocidas

- **Paso de `inputs` a conectados:** funciona únicamente hacia variables destino `mutable` con `visibility: "External"` en el agente conectado. Los `inputs` solo viajan de Global → conectado.
- **`before_reasoning` y `DefaultEinsteinHyperClassifier`:** `before_reasoning` no se permite cuando el router usa `DefaultEinsteinHyperClassifier` (caso de F2); las asignaciones de variables deben ir al inicio de `reasoning.instructions`.
- **`sf agent publish` sin `--skip-retrieve`:** sobrescribe Flows locales (`Cita_ConsultarProximas`, `Contacto_BuscarPorCelular`, `Pendiente_RetomarConversacion`). Si ocurre, restaurar con `git checkout --`.
- **Falsos positivos de Prompt Defense / Einstein Trust Layer (limitación de plataforma):** el clasificador de seguridad nativo de Agentforce se ejecuta *antes* de `agent_router` y `EnabledToolsStep` (`enabled_tools: []`). Se observaron tres efectos:
  - Con el orden original `(F2, F1, F3, F4)`, frases legítimas de F3 (*«¿Qué vacunas tiene QA-Rocky?»*, *«Quiero registrar una mascota nueva»*) se marcaban sistemáticamente como `Prompt_Injection`. Reordenar los `connected_subagent` y `actions` a `(F3, F2, F4, F1)` eliminó ese bloqueo sistemático (12/12 en pruebas).
  - De forma intermitente, repetir consultas de puntos (p. ej. *«Quiero saber cuántos puntos tengo»*) puede disparar `Reverse_Engineering`.
  - Descripciones gráficas de síntomas médicos (p. ej. *«orinando sangre»*) pueden disparar `Inappropriate_Content` en el guardrail de F2 antes de llegar a `F2_Urgencias`.
- **Urgencias en medio de otra conversación:** una urgencia dicha en medio de una cotización queda dentro de F1 hasta que el agente conectado devuelva el control; la prioridad absoluta de urgencia se garantiza en el primer mensaje.
- **Escalamiento:** sigue ADR-027 (sin Omni-Channel); `Escalamiento` informa el horario de atención y no registra pendientes.
- **Riesgo aceptado: verificación de quien no tiene correo (chat web).** Si el contacto no tiene correo, `Verificar_Chat` confirma la identidad con el nombre de una mascota del hogar o con una fecha de cita (`Cita_ConsultarProximas`). `datoConfirmado` también es verdadero con solo el nombre de una mascota del hogar, aunque no tenga citas. Un nombre de mascota es fácil de adivinar, y no hay límite de intentos en esta ruta. Riesgo aceptado por el equipo: se mantiene el autoservicio para quien no tiene correo.
  - **Mejora propuesta:** quitar la mascota como factor. Sin correo, pasar directamente a `Pendiente_RetomarConversacion` para que una persona de Huellitas verifique. Alternativa: exigir la fecha de una cita real, lo que requiere cambiar `Cita_ConsultarProximas` (también lo usa F2, así que hay que validar F2 después).
- **Clave del código de verificación en texto plano:** `Contacto_EnviarCodigo` guarda la clave del paquete `SvcCopilotTmpl` en `Task.Description` (formato `clave|intentos`), y `Contacto_VerificarCodigo` la necesita para comparar. Mitigaciones vigentes: solo se cierran y no se reutilizan los códigos anteriores del mismo usuario al emitir uno nuevo (la búsqueda filtra `OwnerId = $User.Id`, porque el agente no puede actualizar Tasks de otros usuarios); la clave vale 10 minutos y se cierra al usarse o agotarse. Pendiente: que la clave no quede en texto plano. Requiere Shield Platform Encryption o un cambio en el paquete `SvcCopilotTmpl`.
- **Pendientes de verificación fallida:** la ruta final de `Verificar_Chat` crea `Pendiente_RetomarConversacion` solo con el celular, sin `contactoId`, porque la persona no quedó verificada.

## Rollback

Desactivar el agente con `sf agent deactivate --api-name Agente_Global_Huellitas -o <org>` (o reactivar la versión anterior con `--version <N-1>`).
