# Paso manual RB-global-01: crear el usuario del orquestador, conectar los agentes y publicar Agente_Global_Huellitas

## Id

RB-global-01

## HU

Propuesta de orquestación multiagente v3: un agente de entrada único que deriva la conversación al agente del frente que corresponde. Este paso no incluye el canal (WhatsApp o chat web).

## ¿Por qué no viaja por metadata?

1. El orquestador viaja como `AiAuthoringBundle`. Desplegarlo no lo crea: hay que **publicarlo** y **activarlo**; al publicar se generan `Bot`, `BotVersion` y `GenAiPlannerBundle` con Ids propios de cada org.
2. El usuario del agente es un registro de `User`.
3. El `target` de cada agente conectado lleva el Id de la org (`agentforce://X<orgId15>_<Agente>`), por eso se ajusta en cada org.
4. La prueba (`AiEvaluationDefinition`) no se despliega antes de publicar; va como `specs/global/Agente_Global_Pruebas.yaml`.

## Prerrequisitos

- El PR #26 (`Agente_F1_Captacion`) está mergeado y desplegado.
- Los agentes de los frentes están **publicados y activos** en la org: `Agente_F1_Captacion` (`RB-f1-02`) y los de F2, F3 y F4 cuando existan.
- Agentforce habilitado y una licencia Einstein Agent disponible.
- Permission set estándar `AgentforceServiceAgentUser`.
- Salesforce CLI conectado a la org.

## Org destino

Org Core.

## Quién lo ejecuta

Joan o Duván.

## Pasos exactos

1. Crear el usuario del agente (Setup > Users > New User): Username `agente.f1.captacion@huellitas-core.test` (el mismo del bundle, `default_agent_user`) o el usuario que corresponda en la org; perfil **Einstein Agent User**.
2. Asignarle `AgentforceServiceAgentUser`.
3. En `Agente_Global_Huellitas.agent`, en cada bloque `connected_subagent`, reemplazar en `target` el Id de org de 15 caracteres (`00Dfj00000rSwwz`) por el de la org destino. Si algún frente aún no existe, quitar su bloque y su acción `go_to_fN`.
4. Validar y publicar:

   ```
   sf agent validate authoring-bundle --api-name Agente_Global_Huellitas -o <org>
   sf agent publish authoring-bundle --api-name Agente_Global_Huellitas -o <org>
   sf agent activate --api-name Agente_Global_Huellitas -o <org>
   ```

5. Probar: `sf agent preview start --api-name Agente_Global_Huellitas -o <org> --use-live-actions`, y luego `send` y `end`.
6. Crear y ejecutar las pruebas:

   ```
   sf agent test create --spec specs/global/Agente_Global_Pruebas.yaml --api-name Agente_Global_Pruebas -o <org>
   sf agent test run --api-name Agente_Global_Pruebas --wait 10 -o <org>
   ```

## Verificación

- «¿Cuánto cuesta el plan para dos gatos?» responde con 92.315, 166.315 y 221.815.
- Una urgencia en el primer mensaje llega a F2; «¿cuántos puntos tengo?» llega a F4; «quiero información» ofrece las opciones.

## Limitaciones conocidas

- El validador rechaza el bloque `inputs` de `connected_subagent` («target has no variables defined»). Las variables no se pasan al agente conectado; cada agente debe resolver sus datos de la sesión.
- Una urgencia dicha en medio de una cotización queda dentro de F1 hasta que el agente conectado devuelva el control; la regla de urgencia primero solo se garantiza en el primer mensaje.
- El paso a una persona sigue ADR-027 (sin Omni-Channel): `Escalamiento` informa el horario y no registra pendientes.

- «Registrar una mascota» (F3) se marcó como `Prompt_Injection` en las pruebas con el agente de prueba de F3; revisar con el agente real.

## Rollback

Desactivar el agente con `sf agent deactivate --api-name Agente_Global_Huellitas -o <org>`.
