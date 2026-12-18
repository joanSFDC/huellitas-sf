# Runbook de despliegue final: Huellitas (clínica veterinaria) en Salesforce

## 0. Portada

| Campo | Valor |
|---|---|
| Documento | Runbook de despliegue final (`RB-despliegue-final`) |
| Objetivo | Desplegar el proyecto completo en una org nueva, o volver a desplegar la Org Core, sin conocimiento previo |
| Alcance | Metadata que viaja por el pipeline (`force-app/`) y todo lo que no viaja por metadata: usuarios, activaciones, agentes, Knowledge, sitio y chat web, WhatsApp, Data 360, datos y pruebas |
| Fecha de redacción | 18 de diciembre de 2026 |
| Estado verificado en la Core | 17 de diciembre de 2026 (org con alias `huellitas-base`) |
| Versión del repositorio | `origin/main` en el commit `1ef99ec` (merge del PR #62, 17-dic-2026). Todo lo que sigue sale de ese árbol |
| Versión de la API | 68.0 (`sfdx-project.json`) |
| Plantilla de los pasos manuales | La de los RB del proyecto (`CONTRIBUTING.md` §6, `docs/runbook/RB-*.md`). Los pasos nuevos se numeran `RB-final-NN` |

### Cómo usar este documento

1. Lea la sección 1 (resumen y orden de fases) y la sección 2 (prerrequisitos).
2. La sección 3 explica lo que viaja solo por el pipeline y cómo hacer el primer despliegue completo.
3. La sección 4 es la tabla maestra de todo lo que **no** viaja por metadata. Cada fila apunta a un RB existente (en `docs/runbook/`) o a un `RB-final-NN` que está escrito completo en esa misma sección.
4. La sección 5 es la lista de control con casillas, en orden de ejecución. Es la que se marca durante el despliegue.
5. Las secciones 6, 7 y 8 son la matriz de pruebas de aceptación, los problemas conocidos con su solución y los anexos.
6. Lo que no se pudo confirmar con archivos del repositorio o con los hechos verificados de la Core está marcado **«por confirmar»** y reunido en el Anexo D.

Reglas de este documento:
- No contiene credenciales, tokens ni correos personales. Donde hace falta un valor secreto, se indica el nombre del secreto.
- Los comandos usan `<alias>` para la org destino. En la Core el alias es `huellitas-base`.
- Para los comandos de agentes se usa siempre `export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true` en la terminal (hecho verificado 12).
- Un RB existente no se copia aquí: se referencia por archivo y se resume. Aquí solo se añade lo nuevo o corregido.

---

## 1. Resumen ejecutivo y orden de las fases

Huellitas es una red de seis sedes veterinarias en Colombia (Bogotá/Chapinero, Chía, Medellín/Laureles, Envigado, Cali/San Fernando y Bucaramanga/Cabecera). El proyecto entrega cinco agentes de Agentforce: un orquestador (`Agente_Global_Huellitas`) que recibe WhatsApp y chat web, y cuatro agentes conectados por frente (F1 captación y planes, F2 atención y citas, F3 operación clínica, F4 fidelización). Se apoyan en 35 Flows, un modelo de datos propio (sedes, mascotas, citas, vacunas, umbrales de nivel), un Site de Experience Cloud con chat web de Embedded Messaging, el canal de WhatsApp por el paquete BYOC y Data 360 para el cálculo del nivel de fidelización.

El despliegue tiene dos mitades:

- **Lo que viaja por el pipeline** (349 archivos en `force-app/`): objetos, campos, permission sets, roles, colas, grupos, Flows (inactivos), los cinco bundles de agente (solo el borrador), el Site y el chat. Se despliega con GitHub Actions por delta (`sfdx-git-delta`). La primera vez en una org nueva se despliega completo y por etapas (sección 3.6).
- **Lo que no viaja** (activaciones, usuarios, agentes publicados, Knowledge, Data Library, Data 360, datos, paquetes): son pasos manuales. Hay 29 RB existentes y 16 pasos nuevos (`RB-final-01` a `RB-final-16`).

### Orden de las fases

```mermaid
flowchart TD
    F0["Fase 0: preparación<br/>org, licencias, features, paquetes, CLI, secretos del pipeline"]
    F1["Fase 1: pipeline<br/>despliegue completo por etapas (metadata base)"]
    F2["Fase 2: activaciones y seguridad<br/>usuarios agente, rol, permisos, Flows, colas, datos de referencia"]
    F3["Fase 3: agentes<br/>Knowledge y Data Library, ajustes por org, publicar y activar en orden"]
    F4["Fase 4: sitio y canales<br/>chat web, sitio técnico Live, WhatsApp BYOC"]
    F5["Fase 5: Data 360<br/>kit, streams, identidad, Insight, segmento, Copy Field"]
    F6["Fase 6: datos y pruebas<br/>semilla, Testing Center, 12 pruebas manuales"]
    F7["Fase 7: cierre<br/>retirar permisos temporales, restaurar datos de prueba"]
    F0 --> F1 --> F2 --> F3 --> F4 --> F5 --> F6 --> F7
    F5 -. "el segmento y el nivel los lee F4" .-> F3
```

Dependencias duras entre fases (por qué el orden importa):

| Dependencia | Motivo |
|---|---|
| Fase 0 antes de la 1 | Sin los secretos y el usuario de integración, el pipeline no autentica. Sin Knowledge, Messaging, Data 360 y Entitlements, el despliegue falla en los permission sets y los Flows |
| Metadata base antes de los usuarios agente | Los permission sets, el rol y las colas deben existir para poder asignarlos |
| Usuarios agente antes de los bundles | Si `default_agent_user` apunta a un usuario que no existe, el despliegue del bundle falla (`RB-f4-06`) |
| Data Library antes de publicar F2 | El bundle de F2 lleva el `rag_feature_config_id` y el retriever propios de cada org |
| Flows activos antes de publicar los agentes | Un Flow solo puede ser acción de Agentforce cuando está activo |
| Agentes publicados antes del chat y del canal | El `MessagingChannel` apunta a `Agente_Global_Huellitas`; el `Bot` solo existe tras publicar (`RB-f2-03`) |
| Rol `Agentes Huellitas` asignado antes de probar Knowledge | Sin rol el retriever devuelve vacío |
| Data 360 antes de la prueba de puntos y beneficio | `Contact.Nivel_Fidelizacion__c`, `Puntos_Acumulados__c` y el segmento los llena Data 360 |

---

## 2. Prerrequisitos

### 2.1 Org destino

| Requisito | Detalle | Fuente |
|---|---|---|
| Tipo de org | `Developer Edition` o `Enterprise Edition`. Los scripts de datos abortan con cualquier otro tipo | `scripts/sdo/config/proteccion.json` |
| Plantilla de la org | La Core es una org con plantilla de demostración de Salesforce (aparecen perfiles `SDO-*` y Flows `SDO_Service_*`). El repo supone objetos y valores que traen esas orgs (por ejemplo `Knowledge__kav` con el tipo de registro `SDO_Knowledge_FAQ`) | `RB-f2-04`, `RB-f2-reclamos`, permission sets. Si la org nueva no es de esa plantilla, ver Anexo D |
| API | 68.0 | `sfdx-project.json` |
| Idioma y zona | Español (Colombia), zona `America/Bogota` | `RB-base-04` |
| Moneda | Org multimoneda: USD como moneda corporativa y COP activa, tasa 3500, 0 decimales | Hecho 10. Paso en `RB-final-01` |

### 2.2 Funcionalidades que deben estar activas

| Funcionalidad | Dónde se comprueba | Quién la necesita |
|---|---|---|
| Agentforce y licencia **Einstein Agent** (User License) libre: 5 usuarios | Setup > Company Information > User Licenses | Los 5 agentes |
| Contactos en varias cuentas (`AccountContactRelation`) | Setup > Account Settings. Ver `RB-base-01` | Flows de hogares e identidad |
| Data Protection and Privacy (`Individual`, `ContactPointTypeConsent`) | Ver `RB-base-02` | F1, F4 |
| Messaging / Enhanced Messaging (objeto `MessagingEndUser`) y Digital Experiences | Setup | Chat web, WhatsApp, Flows de identidad |
| Entitlement Management | Viaja en `settings/Entitlement.settings-meta.xml`; solo se verifica | Reclamos |
| Orders | Viaja en `settings/Order.settings-meta.xml` | Canje de puntos |
| Live Message | Viaja en `settings/LiveMessage.settings-meta.xml` | Mensajería |
| Salesforce Knowledge con el idioma Español (`es`) activo | Setup > Knowledge Settings | F2 y Global |
| Data 360 (Data Cloud) con el espacio de datos `default` | Setup > Data 360 | Retriever de Knowledge, kit F4 |
| Paquete administrado `SvcCopilotTmpl` instalado | Setup > Installed Packages | Flows `Contacto_EnviarCodigo` y `Contacto_VerificarCodigo` (código por correo del chat web) |
| Paquete «WhatsApp BYOC Demo (Meta)» instalado y su External Client App autorizada | Setup > Installed Packages | Canal de WhatsApp (`RB-global-02`) |

### 2.3 Herramientas de quien despliega

| Herramienta | Versión o nota |
|---|---|
| Salesforce CLI (`sf`) | La última (el pipeline la instala con `npm install --global @salesforce/cli`) |
| Plugin `sfdx-git-delta` | `echo y \| sf plugins install sfdx-git-delta` |
| Plugin Code Analyzer | `echo y \| sf plugins install @salesforce/plugin-code-analyzer` (solo si se valida en local) |
| Node.js | 24 o superior (workflows y script de la semilla) |
| `git` y `jq` | `jq` lo usan los scripts de la sección 4 |
| Terminal de agentes | `export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true` |

Autenticación local contra la org destino (sin guardar credenciales en el repo):

```bash
sf org login web --alias <alias> --instance-url https://login.salesforce.com   # o la URL de la org
sf org display --target-org <alias>
```

> Regla del proyecto (`CONTRIBUTING.md` §4 y §5): desde un equipo local solo se despliega a la SDO propia. La Org Core se despliega **solo por el pipeline**. Las instrucciones de la sección 3.6 son para una org nueva o para una recuperación autorizada; quien despliega confirma con el administrador de la org antes de usarlas sobre la Core.

### 2.4 Secretos y variables del pipeline

Los workflows `Validar PR` y `Desplegar` usan **solo secretos** (no usan variables de GitHub):

| Secreto | Para qué | Dónde se usa |
|---|---|---|
| `ORG_JWT_KEY` | Llave privada del flujo OAuth JWT Bearer. El workflow la guarda en un archivo temporal con permisos `600` | `sf org login jwt --jwt-key-file` |
| `ORG_CLIENT_ID` | Consumer Key de la External Client App `DevOps External App` | `--client-id` |
| `ORG_USERNAME` | Username del usuario de integración | `--username` |
| `ORG_INSTANCE_URL` | URL de la org (login) | `--instance-url` |

El usuario de integración, su permission set `DevOps_CICD_Deploy` y la External Client App están en **`RB-devops-01`** (archivo `docs/runbook/RB-integration-user.md`). La carga de los cuatro secretos en GitHub y la protección de la rama están en `RB-final-02`.

Reglas de contribución que condicionan el pipeline (hechos verificados 1):
- `main` está protegida; todo llega por PR; cada PR requiere **dos aprobaciones**.
- Los commits **no deben llevar `Co-authored-by`** de herramientas: hizo fallar el delta de «Desplegar» una vez.
- Formato de commit: `tipo(scope/frente): descripción en minúsculas y en español`.

---

## 3. Qué viaja por el pipeline

### 3.1 Inventario por tipo de metadata (`origin/main`, `1ef99ec`)

| Tipo de metadata (carpeta de `force-app/main/default`) | Cantidad | Ejemplos |
|---|---|---|
| Objetos (`objects/`) | 15 objetos, 110 archivos | `Sede__c`, `Mascota__c`, `Cita__c`, `Vacuna_Aplicada__c`, `Umbral_Nivel__c`, `Pregunta_Preconsulta__c`, `Tipo_Cita__mdt`; extensiones de `Account`, `Asset`, `Case`, `Contact`, `Lead`, `MessagingSession`, `Order`, `Product2` |
| Campos personalizados | 79 | `Cita__c` 17, `Sede__c` 13, `Lead` 10, `Mascota__c` 7, `Umbral_Nivel__c` 6, `Vacuna_Aplicada__c` 6, `Contact` 4 (`Nivel_Fidelizacion__c`, `Puntos_Acumulados__c`, `Puntos_Canjeados__c`, `Puntos_Muestra__c`) |
| Reglas de validación | 9 | `Contact` (`Celular_formato_colombia`, `Otro_celular_formato_colombia`), `Sede__c` 2, `Case`, `Cita__c`, `Order`, `Product2`, `Vacuna_Aplicada__c` |
| Tipos de registro | 6 | `Account`: `Empresa`, `Hogar`; `Case`: `Reclamo`, `Urgencia`; `Lead`: `Convenio_Empresa`, `Plan_Familiar` |
| Vistas de lista | 1 | `Cita__c` (`Agenda_Sede_Chia`) |
| Custom metadata | 1 registro | `Tipo_Cita.VACUNA` (30 minutos) |
| Permission sets | 16 | `Huellitas_Recepcion`, `Huellitas_Veterinario`, `Huellitas_Administradora`, `Huellitas_Gerencia`, `Huellitas_EncargadoTienda`, `Asesor_planes`, `Asesor_convenios`, `Administracion_precios`, `Huellitas_Agente`, `Huellitas_Agente_Captacion`, `Huellitas_Agente_Cotizacion`, `Huellitas_F2_Agente`, `Huellitas_F3_Agente`, `Huellitas_F4_Agente`, `Huellitas_Global_Agente`, `F2_Agente_Lectura_Hogar` |
| Permission set groups | 3 | `Grupo_Administradora`, `Grupo_Tienda`, `Huellitas_Orquestador_PSG` |
| Roles | 16 | `Gerencia_General`, `Comercial`, `Tienda`, `Administradora_<Sede>` (6), `Equipo_<Sede>` (6), `Agentes_Huellitas` |
| Grupos públicos | 6 | `Grupo_Sede_Bogota`, `_Chia`, `_Medellin`, `_Envigado`, `_Cali`, `_Bucaramanga` |
| Colas | 12 | `Cola_<Sede>` (6), `Cola_Urgencias_Chapinero`, `Cola_Convenios`, `Cola_Asesores_Comerciales`, `Cola_Interesados_*` (3) |
| Reglas de compartición | 3 archivos | `Case`, `Cita__c`, `Sede__c` |
| Flows | 35 (31 en `Draft`, 4 en `Active`) | Lista en el Anexo B |
| Agentes (`aiAuthoringBundles`) | 5 bundles (10 archivos) | `Agente_Global_Huellitas`, `Agente_F1_Captacion`, `Agente_F2_Atencion`, `Agente_F3_OperacionClinica`, `Agente_F4_Fidelizacion` |
| Layouts | 7 | `Case`, `Cita__c`, `Mascota__c`, `Sede__c`, `Umbral_Nivel__c`, `Vacuna_Aplicada__c`, `Pregunta_Preconsulta__c` |
| Pestañas (`tabs`) | 5 | `Cita__c`, `Mascota__c`, `Sede__c`, `Umbral_Nivel__c`, `Pregunta_Preconsulta__c` |
| Valores estándar (`standardValueSets`) | 7 | `CaseOrigin` (agrega `WhatsApp` y `Chat web`), `CaseReason`, `CaseStatus`, `OrderStatus`, `OrderType`, `Product2Family`, `AccountContactMultiRoles` |
| Ajustes (`settings`) | 3 | `Entitlement`, `LiveMessage`, `Order` |
| Entitlements | 3 piezas | `reclamos_huellitas` (proceso), `Primera respuesta` (hito), `workflows/Case` (2 tareas de aviso) |
| Notificaciones | 2 | `Urgencia_Guardia` (personalizada), `Aviso_Asesor_Comercial` |
| Categorías de datos | 1 | `Sede` (`Todas` y las 6 sedes) |
| Site y chat (Experience Cloud) | 2 `Network`, 2 `CustomSite`, 2 `DigitalExperienceConfig`, 2 `DigitalExperienceBundle` (100 archivos) | `Huellitas Site 2` / `Huellitas_Site_21` y `ESW_Huellitas_Chat_1796836782695` |
| Chat web | 1 `MessagingChannel`, 1 `EmbeddedServiceConfig`, 1 `BrandingSet` | `Huellitas_Chat_Web` |

No hay código Apex ni LWC en el repositorio (no existe `classes/`, `triggers/` ni `lwc/`). Por eso `RunLocalTests` en «Validar PR» no ejecuta pruebas de Apex del proyecto.

### 3.2 Por frente

| Frente | Qué trae el pipeline |
|---|---|
| **Base (compartido)** | Modelo de datos (`Sede__c`, `Mascota__c`, `Cita__c`, `Vacuna_Aplicada__c`, `Tipo_Cita__mdt`), campos de `Contact`/`Case`/`Order`/`Asset`/`Product2`, validaciones de celular `+57`, roles, grupos, colas, compartición, `settings`, valores estándar. Flows globales: `Contacto_BuscarPorCelular`, `Hogar_ListarPorContacto`, `Telefono_Normalizar`, `Fecha_CalcularDiaHabil`, `Consentimiento_Registrar`, `Notificacion_AvisarCola`, `Contacto_EnviarCodigo`, `Contacto_VerificarCodigo` |
| **F1 captación** | `Agente_F1_Captacion`; Flows `Plan_Cotizar`, `Lead_RegistrarInteresado`, `Lead_RegistrarSolicitudAsesor`, `Lead_RegistrarEmpresa`; tipos de registro de `Lead`; permission sets `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion`, `Asesor_planes`, `Asesor_convenios`; `Aviso_Asesor_Comercial` |
| **F2 atención** | `Agente_F2_Atencion`; 17 Flows (citas, pendientes, urgencias, reclamos); `Cita__c`, `Case` con `Reclamo`/`Urgencia`; entitlement y hito; `Urgencia_Guardia`; `Huellitas_F2_Agente`; categoría `Sede` |
| **F3 operación clínica** | `Agente_F3_OperacionClinica`; Flows `Mascota_Registrar`, `Vacuna_Consultar`; `Vacuna_Aplicada__c`; `Huellitas_F3_Agente` |
| **F4 fidelización** | `Agente_F4_Fidelizacion`; Flows `Puntos_Consultar`, `Canje_Crear`, `FL_F4_RegistrarOptOut`, `FL_F4_ConsultarBeneficio`; `Umbral_Nivel__c`; campos de puntos de `Contact`; `Huellitas_F4_Agente` |
| **Global** | `Agente_Global_Huellitas`; `Huellitas_Global_Agente`; `Huellitas_Orquestador_PSG`; `MessagingSession.Sede_Destino__c` |
| **Site y chat** | Site LWR `Huellitas Site 2`, sitio técnico `ESW_Huellitas_Chat_*`, `MessagingChannel` y `EmbeddedServiceConfig` `Huellitas_Chat_Web`, `BrandingSet` |

### 3.3 Qué ignora el pipeline

| Mecanismo | Contenido | Efecto |
|---|---|---|
| `.sgdignore` | `.github/` y `data360/` | `sfdx-git-delta` no incluye esos archivos en el delta. El kit `Huellitas_F4_Kit` (385 archivos) se despliega a mano |
| `.forceignore` | `package.xml`, `**/jsconfig.json`, `**/.eslintrc.json`, `**/__tests__/**`, `node_modules/` | La CLI no los sube. Nota: el `package.xml` de la raíz de `data360/` no se afecta porque ese directorio tiene su propio `sfdx-project.json` |
| `sfdx-project.json` | Un solo directorio de paquete: `force-app` | El kit `data360/` es un proyecto aparte |
| Carpetas fuera de `force-app/` | `docs/`, `specs/` (pruebas de Testing Center), `scripts/sdo/` (semilla), `config/` | No viajan |
| `manifest/` | No existe en el repo (`CONTRIBUTING.md` §3 prohíbe versionarlo) | El pipeline genera el manifest virtual con el delta |

### 3.4 Cómo corren «Validar PR» y «Desplegar»

| | **Validar PR** (`pr-main-branch.yml`) | **Desplegar** (`deploy-main-branch.yml`) |
|---|---|---|
| Disparador | PR hacia `main` (`opened`, `synchronize`, `reopened`) | `push` a `main` con cambios en `force-app/**` |
| Concurrencia | Grupo `huellitas-org`, sin cancelar | Grupo `huellitas-org`, sin cancelar |
| Ambiente | `ubuntu-latest`, Node 24, CLI instalada por npm | Igual |
| Autenticación | `sf org login jwt` con los 4 secretos, alias `org` | Igual |
| Code Analyzer | `sf code-analyzer run --workspace force-app --view table` (sin bloqueo: el job no falla por hallazgos) | No corre |
| Delta | `sf sgd source delta --to HEAD --from origin/main --output-dir delta --generate-delta --ignore-whitespace --ignore .sgdignore` | Igual, con `--from ${{ github.event.before }}` |
| Acción sobre la org | `sf project deploy validate --manifest delta/package/package.xml --test-level RunLocalTests --wait 30` | `sf project deploy start --manifest delta/package/package.xml --test-level NoTestRun --wait 30` |
| Borrados | Si `destructiveChanges.xml` trae `<types>`: agrega `--post-destructive-changes` | Igual |
| Sin metadata | Mensaje «El pull request no trae metadata nueva ni modificada.» | Mensaje «Este commit no trae metadata.» |

Reglas operativas aprendidas (hechos verificados 1):

- **Re-ejecutar un check viejo** reutiliza el commit de fusión viejo y puede producir un **delta destructivo** (borra en la org lo que ya se había desplegado). Solución: subir un commit nuevo que fusione `main` en la rama y dejar que el check corra de nuevo; no usar «Re-run».
- Un commit con `Co-authored-by` de una herramienta hizo fallar el delta de «Desplegar» una vez. No se incluye ese trailer.
- Los Flows llegan en `Draft` y los agentes llegan como borrador del bundle: el pipeline **no activa ni publica** nada.
- Un deploy del bundle de un agente desde `main` **sobrescribe el borrador** que haya en la org (incluidos los ajustes por org de la sección 4, `RB-final-06`).
- Si un Flow se renombra o se retira del repo, la validación puede fallar con `insufficient access rights on cross-reference id` al intentar borrarlo; se resolvió con líneas temporales en `.sgdignore` (`RB-f3-04`).

### 3.5 Orden de dependencias entre componentes

El Metadata API resuelve el orden dentro de un mismo despliegue, pero estas dependencias obligan a separar etapas en una org nueva:

| Componente | Necesita antes | Motivo |
|---|---|---|
| Objetos, campos, reglas | Funcionalidades de la sección 2.2 | `Knowledge__kav`, `MessagingEndUser`, `AccountContactRelation`, `Individual` |
| Permission sets | Objetos, campos y Flows | Dan permiso a campos y a Flows (`flowAccesses`) |
| `Huellitas_F2_Agente` y `Huellitas_Global_Agente` | Knowledge y el espacio de datos `default` | Llevan lectura de `Knowledge__kav` y `dataspaceScopes` |
| Flows | Objetos, `SvcCopilotTmpl` (dos Flows), Messaging | Subflujos del paquete y `MessagingEndUser` |
| Entitlement process | `Entitlement.settings` | Sin Entitlement activo falla el hito |
| Bundles de agente | Usuarios agente existentes, Flows, permission sets | `default_agent_user` debe existir |
| `Agente_Global_Huellitas` | Los cuatro agentes conectados publicados y activos; Id de org en los `target` | `RB-global-01` |
| `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet` | `Bot` de `Agente_Global_Huellitas` | `sessionHandlerAsa` apunta al agente; la validación falla con «no Bot named … found» |
| Sitio técnico y `Huellitas Site 2` | Digital Experiences | `Network` `UnderConstruction` en `main` |

### 3.6 Primer despliegue completo en una org nueva (y re-despliegue de la Core)

El pipeline solo despliega el delta entre dos commits; no hay en el repo un procedimiento de despliegue completo. El siguiente procedimiento es una **propuesta construida con los comandos de los workflows y los hallazgos de `RB-f2-03`** y está marcado **«por confirmar»** hasta probarse en una org vacía (Anexo D, punto 1). Se ejecuta en `RB-final-03`.

Idea: en lugar de desplegar el delta de un commit, se calcula el delta desde el árbol vacío de git hasta `main`. Así el manifest trae todo el contenido de `force-app/`, y se hace en etapas para respetar las dependencias de la tabla anterior.

| Etapa | Contenido | Condición para pasar a la siguiente |
|---|---|---|
| A | Todo `force-app/` **excepto** `AiAuthoringBundle`, `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet`, `Network`, `CustomSite`, `DigitalExperienceConfig`, `DigitalExperienceBundle` | Despliegue en estado `Succeeded`. Flows en `Draft` |
| B | Ajustes por org, usuarios agente y rol (`RB-final-04`, `RB-final-05`, `RB-final-06`) | Usuarios creados |
| C | Los 5 bundles de agente | Despliegue exitoso (borradores) |
| D | Publicar y activar agentes (`RB-final-09`) | Los 5 agentes activos |
| E | Site, sitio técnico, `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet` | Despliegue exitoso; luego `RB-final-10` |

### 3.7 Verificación posterior al despliegue (por tipo)

Cada comando se ejecuta con `-o <alias>`. Los resultados esperados salen del repo en `1ef99ec`.

| Tipo | Comando | Esperado |
|---|---|---|
| Objetos propios | `sf sobject describe -s Sede__c -o <alias> --json \| jq '.result.fields \| length'` y lo mismo para `Cita__c`, `Mascota__c` | Existen (los campos propios terminan en `__c`) |
| Campos de `Contact` | `sf data query -q "SELECT Nivel_Fidelizacion__c, Puntos_Acumulados__c, Puntos_Canjeados__c, Puntos_Muestra__c FROM Contact LIMIT 1" -o <alias>` | Sin error de campo inexistente |
| Tipos de registro | `sf data query -q "SELECT SobjectType, DeveloperName FROM RecordType WHERE DeveloperName IN ('Empresa','Hogar','Reclamo','Urgencia','Convenio_Empresa','Plan_Familiar')" -o <alias>` | 6 filas |
| Permission sets | `sf data query -q "SELECT COUNT() FROM PermissionSet WHERE Name IN ('Administracion_precios','Asesor_convenios','Asesor_planes','F2_Agente_Lectura_Hogar','Huellitas_Administradora','Huellitas_Agente','Huellitas_Agente_Captacion','Huellitas_Agente_Cotizacion','Huellitas_EncargadoTienda','Huellitas_F2_Agente','Huellitas_F3_Agente','Huellitas_F4_Agente','Huellitas_Gerencia','Huellitas_Global_Agente','Huellitas_Recepcion','Huellitas_Veterinario')" -o <alias>` | 16 (los 3 grupos son aparte: `SELECT DeveloperName FROM PermissionSetGroup`) |
| Roles | `sf data query -q "SELECT Name FROM UserRole ORDER BY Name" -o <alias>` | Incluye los 16 roles de `roles/` (la org puede traer otros de la plantilla) |
| Colas | `sf data query -q "SELECT DeveloperName FROM Group WHERE Type='Queue' AND DeveloperName LIKE 'Cola_%'" -o <alias>` | 12 colas |
| Flows | Ver el Anexo A.1 (consulta por Tooling API) | 35; 4 `Active` y 31 `Draft` justo tras el despliegue |
| Agentes (borrador) | `sf data query -q "SELECT DeveloperName FROM BotDefinition WHERE DeveloperName LIKE 'Agente_%'" -o <alias>` | Aparecen tras la **publicación**, no tras el despliegue |
| Entitlement | `sf data query -q "SELECT DeveloperName FROM SlaProcess WHERE DeveloperName='Reclamos_Huellitas'" -o <alias>` | 1 fila |
| Categorías | Setup > Data Categories | Existe el grupo `Sede` con `Todas` y las 6 sedes |
| Site | `sf data query -q "SELECT Name, Status, UrlPathPrefix FROM Network" -o <alias>` | `Huellitas Site 2` y `ESW_Huellitas_Chat_1796836782695` |
| Canal | `sf data query -q "SELECT DeveloperName, MasterLabel FROM MessagingChannel" -o <alias>` | `Huellitas_Chat_Web` (**por confirmar** los campos con `sf sobject describe -s MessagingChannel`) |

---

## 4. Qué no viaja por metadata

### 4.1 Plantilla de los pasos manuales

Todos los RB del proyecto tienen las mismas secciones y en este orden (`CONTRIBUTING.md` §6 y `docs/runbook/RB-base-05.md` como modelo): **Id**, **HU**, **¿Por qué no viaja por metadata?** (con enlace a la documentación oficial), **Prerrequisitos**, **Org destino**, **Quién lo ejecuta**, **Pasos exactos**, **Resultado esperado y evidencia**, **Cómo se verifica**, **Cómo se deshace** y **Estado y fecha**. Los pasos `RB-final-NN` de este documento usan exactamente esa plantilla. Cuando se lleven al repositorio, cada uno pasa a ser un archivo `docs/runbook/RB-final-NN.md`.

### 4.2 Tabla maestra, en orden de ejecución

Leyenda de «Existe en repo»: **Sí** = ya hay un archivo en `docs/runbook/`; **No** = se escribe aquí como `RB-final-NN`.

| # | Fase | Id RB | Qué | Por qué no viaja por metadata | Quién y cuándo | Dependencia | Existe en repo |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `RB-devops-01` | Usuario de integración CI/CD, permission set `DevOps_CICD_Deploy`, External Client App JWT | Usuarios, licencias y certificados no se versionan antes de tener pipeline | Administrador de la org; antes del primer check | Licencia Salesforce Integration | Sí (`RB-integration-user.md`) |
| 2 | 0 | `RB-final-01` | Verificar prerrequisitos de plataforma: multimoneda COP, paquete `SvcCopilotTmpl`, features | Son ajustes de org y paquetes, no metadata del repo | Administrador; antes del despliegue | Org destino lista | No |
| 3 | 0 | `RB-base-01` | Activar Contacts to Multiple Accounts | Salesforce indica no activarlo por Metadata API | Administrador; antes del despliegue de Flows | — | Sí |
| 4 | 0 | `RB-base-02` | Verificar o activar Data Protection and Privacy | El ajuste no tiene campo en la Metadata API | Administrador; antes de los Flows de consentimiento | — | Sí |
| 5 | 0 | `RB-final-02` | Cargar los 4 secretos en GitHub y proteger `main` (dos aprobaciones) | Son configuración del repositorio, no de la org | Administrador del repositorio; antes del primer PR | `RB-devops-01` | No |
| 6 | 1 | `RB-final-03` | Despliegue completo por etapas en una org nueva o re-despliegue de la Core | El pipeline solo despliega delta | Quien despliega; después de la fase 0 | Fase 0 completa | No |
| 7 | 2 | `RB-base-04` | Usuarios internos de prueba, permission sets asignados, miembros de colas y grupos públicos | Usuarios y asignaciones son datos; los miembros de grupos no viajan | Administrador; tras el despliegue base | `RB-final-03` etapa A | Sí |
| 8 | 2 | `RB-final-04` | Crear los 5 usuarios agente y asignar licencias y permission sets | Los usuarios son registros de `User` | Administrador; antes de desplegar los bundles | Etapa A | No |
| 9 | 2 | `RB-final-05` | Asignar el rol `Agentes Huellitas` a los usuarios agente | La asignación de rol es un dato del usuario (el rol sí viaja) | Administrador; tras `RB-final-04` | `RB-final-04` | No |
| 10 | 2 | `RB-base-03` | Cargar las 6 sedes (`Sede__c`) | Son registros | Administrador; tras el despliegue base | Objetos desplegados | Sí |
| 11 | 2 | `RB-f1-03` | Horario `Huellitas Lun–Sáb 7–19` y 36 festivos, propósitos de uso de datos, colas | `BusinessHoursSettings` exige el horario por defecto de la org; festivos y propósitos son registros | Administrador | `RB-base-03` | Sí |
| 12 | 2 | `RB-f4-05` | Propósitos de uso de datos `Promociones` y `Servicio Clínico` | `DataUsePurpose` es un objeto de datos | Administrador | Privacidad activa | Sí |
| 13 | 2 | `RB-f2-reclamos` (pasos 1 a 8) | Entitlement `Plazo Reclamos Huellitas`, cuenta interna, desactivar Flows `SDO_Service_*`, datos de `Sede__c` | Registros y Flows de la plantilla de la org | Administrador | Sedes y horario | Sí |
| 14 | 2 | `RB-final-08` | Activar los 35 Flows en bloque y en orden | El pipeline los despliega en `Draft` | Administrador | Pasos 7 a 13 | No (referencia a `RB-base-05`, `RB-f2-flows`, `RB-f1-01`, `RB-f1-03`, `RB-f1-04`, `RB-f1-05`, `RB-f3-01`, `RB-f3-02`, `RB-f4-07`, `RB-f4-08`, `RB-f4-09`, `RB-f4-11`) |
| 15 | 2 | `RB-f1-01`, `RB-f3-02`, `RB-f2-02` | Catálogo de planes y precios, calendario de vacunas, datos de prueba de citas | Son registros (`Product2`, `PricebookEntry`) | Administrador | Pricebook estándar | Sí |
| 16 | 3 | `RB-final-06` | Ajustar valores propios de la org en bundles y en un Flow | Id de org, dominio de usuarios, retriever y segmento son propios de cada org | Quien despliega; antes de desplegar los bundles | Pasos 8 y 17 | No |
| 17 | 3 | `RB-f2-04` + `RB-final-07` | Knowledge en español, Data Library, índice, acceso al espacio de datos | Artículos son registros; la Data Library genera Ids propios de cada org | Administrador | Rol, Data 360, Knowledge | Sí + No |
| 18 | 3 | `RB-final-03` etapa C | Desplegar los 5 bundles (borrador) | — | Quien despliega | Pasos 8, 14, 16, 17 | No |
| 19 | 3 | `RB-f1-02`, `RB-f2-agente`, `RB-f3-03`, `RB-f4-06`, `RB-global-01` y `RB-final-09` | Publicar y activar los 5 agentes en orden | Publicar y activar es estado de la org | Administrador | Paso 18 | Sí + No |
| 20 | 4 | `RB-f2-03` + `RB-final-10` | Site, sitio técnico Live y publicado, whitelist de iframes, remitente, marca, CMS | Imágenes del CMS, Experience Builder, publicación y verificación de correo son manuales | Administrador | Agentes activos | Sí + No |
| 21 | 4 | `RB-final-11` | Comprobar el correo del código de verificación del chat web | Depende del paquete `SvcCopilotTmpl` | Administrador | Paso 20 | No |
| 22 | 4 | `RB-global-02` | Canal de WhatsApp BYOC, enrutamiento a `Agente_Global_Huellitas`, QR | El canal lo crea el paquete en cada org | Administrador con el teléfono del negocio | Agentes activos | Sí |
| 23 | 5 | `RB-f4-10` + `RB-final-14` | Kit Data 360, streams, identidad, Insight, segmento, Copy Field | `data360/` está ignorado; el Copy Field solo existe por UI | Administrador con Data 360 Architect | `Contact` con campos desplegados | Sí + No |
| 24 | 6 | `RB-final-12` | Permission set temporal de carga de datos | FLS: los campos nuevos quedan ocultos al administrador | Administrador; antes de la semilla | Etapa A | No |
| 25 | 6 | `RB-final-13` | Semilla de datos (`cargar-semilla.mjs`) | Son registros | Administrador | Pasos 10, 12, 24 | No |
| 26 | 6 | `RB-f4-09`, `RB-f4-11` | Activar opt-out y beneficio; producto `CON-SEN-7`; registro `UNICO` | Flows `Draft`, registros | Administrador | Pasos 14, 23 | Sí |
| 27 | 6 | `RB-final-15` | Pruebas: Testing Center y 12 pruebas manuales | Las pruebas no se despliegan antes de publicar | Administrador | Todo lo anterior | No |
| 28 | 7 | `RB-final-16` | Cierre: retirar permisos temporales y restaurar datos de prueba | Datos y asignaciones | Administrador | Paso 27 | No |
| — | opc. | `RB-f3-04` | Retirar los Flows viejos `FL_Mascota_Registrar` y `FL_Vacunas_Consultar` | El borrado se evita en el pipeline | Solo en orgs que los tengan | — | Sí |

### 4.3 Valores propios de cada org (resumen)

Estos valores están escritos en `force-app/` con los de la Core y deben cambiarse en una org nueva (`RB-final-06`):

| Valor | Archivo | Valor en la Core | Cómo se obtiene en una org nueva |
|---|---|---|---|
| Id de org de 15 caracteres en los `target` de los agentes conectados | `Agente_Global_Huellitas.agent` (4 líneas) | `agentforce://X00Dg800000U88Tl_<Agente>` | `sf data query -q "SELECT Id FROM Organization" -o <alias>` (15 primeros caracteres) |
| Dominio de los usuarios agente | los 5 `.agent` (`default_agent_user`) | `@huellitas-base.test` | Se define al crear los usuarios (`RB-final-04`) |
| `rag_feature_config_id` | `Agente_F2_Atencion.agent` | `ARFPC_1JDg8000007bnKHGAY` | Salida de `sf agent adl create` (`RB-final-07`) |
| Retriever | `Agente_F2_Atencion.agent` | `retriever://KA_Huellitas_Preguntas_Frecuentes_1Cx_8Tlce90e6e0` | Igual |
| Id del segmento y tabla de membresía | `FL_F4_ConsultarBeneficio.flow-meta.xml` | `1sgg8000000iXTJ` y `ssotIndividualIrhi_Unified_SM_17973738__dlm` | Tras publicar `Segmento_Senior` (`RB-final-14`) |
| Id de `DataUsePurpose` Promociones en el segmento | UI del segmento | `0ZWg80000005DmEGAU` | `SELECT Id, Name FROM DataUsePurpose` |
| URL del Site en la whitelist de iframes | `CustomSite` del sitio técnico | `https://trailsignup-a9c03d8d4335ec.my.site.com` | Dominio de la org nueva |
| Dirección remitente del `Network` | `networks/*.network-meta.xml` | dirección personal (no se reproduce aquí) | Una dirección de la empresa verificada |

---

### 4.4 Pasos manuales nuevos (`RB-final-01` a `RB-final-16`)

> Convención de títulos en este documento: cada RB es un `###`; sus secciones son `####` y mantienen los nombres y el orden de la plantilla.

---

### Paso manual RB-final-01: verificar los prerrequisitos de plataforma de la org destino (moneda COP, paquete `SvcCopilotTmpl` y funcionalidades)

#### Id

RB-final-01

#### HU

Sin HU propia: es un paso de preparación que piden todos los frentes. Sustenta `RB-base-01`, `RB-base-02`, `RB-f2-reclamos`, `RB-global-01` y `RB-f2-flows` (sección «Pendientes para Core»).

#### ¿Por qué no viaja por metadata?

1. La moneda (multimoneda, moneda COP y tasa de conversión) son ajustes de la org y de `Organization`, no componentes del repositorio.
2. El paquete administrado `SvcCopilotTmpl` se instala desde un enlace de instalación; sus Flows `SvcCopilotTmpl__SendVerificationCode` y `SvcCopilotTmpl__VerifyCode` los llaman `Contacto_EnviarCodigo` y `Contacto_VerificarCodigo`. Sin el paquete, el despliegue de esos dos Flows falla.
3. Las funcionalidades de la sección 2.2 (Agentforce, Knowledge, Messaging, Data 360, Digital Experiences) se habilitan por Setup o por licencia.
- [Metadata API: tipos que no cubren los ajustes de la org](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_intro.htm)

#### Prerrequisitos

- Quien ejecuta es administrador de la org con CLI autenticada (`sf org display --target-org <alias>`).
- La org es `Developer Edition` o `Enterprise Edition`.
- Se conoce el enlace de instalación del paquete `SvcCopilotTmpl` (**por confirmar**: el repositorio no lo contiene; ver Anexo D).

#### Org destino

Org nueva, o la Core para verificar.

#### Quién lo ejecuta

El administrador de la org, antes de la fase 1.

#### Pasos exactos

1. Verificar el tipo de org y la identidad de la CLI:

   ```bash
   sf data query -q "SELECT Id, Name, OrganizationType, IsSandbox, DefaultLocaleSidKey FROM Organization" -o <alias>
   ```

2. **Moneda.** Si la org no es multimoneda: Setup > Company Information > **Edit** > activar «Activate Multiple Currencies». Después, Setup > Manage Currencies: moneda corporativa **USD**; agregar **COP** como moneda activa con tasa de conversión **3500** y **0 decimales**. (Hecho verificado 10 de la Core. No hay forma documentada en el repo de desactivar multimoneda; **por confirmar** si se necesita deshacerlo.) Comprobar:

   ```bash
   sf data query -q "SELECT IsoCode, IsActive, ConversionRate, DecimalPlaces, IsCorporate FROM CurrencyType" -o <alias>
   ```

3. **Paquete `SvcCopilotTmpl`.** Instalar el paquete (para todos los usuarios o solo administradores, según indique quien lo provee). Comprobar:

   ```bash
   sf package installed list -o <alias>
   sf data query --use-tooling-api -q "SELECT DeveloperName, NamespacePrefix FROM FlowDefinition WHERE NamespacePrefix = 'SvcCopilotTmpl'" -o <alias>
   ```

4. **Funcionalidades.** Comprobar una por una (sección 2.2): Knowledge con Español (`es`), Digital Experiences, Messaging, Entitlement Management, Data 360 con el espacio `default`, Agentforce y licencias Einstein Agent libres:

   ```bash
   sf data query -q "SELECT Name, TotalLicenses, UsedLicenses FROM UserLicense WHERE Name LIKE '%Einstein%' OR Name LIKE '%Agent%'" -o <alias>
   ```

   Deben quedar libres al menos 5 licencias Einstein Agent (una por agente).
5. Ejecutar `RB-base-01` (Contacts to Multiple Accounts) y `RB-base-02` (Data Protection and Privacy) según sus archivos.
6. Instalar el paquete «WhatsApp BYOC Demo (Meta)» solo cuando se llegue a `RB-global-02`.

#### Resultado esperado y evidencia

Org con multimoneda USD/COP, paquete `SvcCopilotTmpl` instalado, funcionalidades activas y 5 licencias Einstein Agent libres. Evidencia: salida de las consultas anteriores adjunta al registro del despliegue.

#### Cómo se verifica

Las consultas del paso 2, 3 y 4. Los Flows `SvcCopilotTmpl__*` aparecen en la consulta del paso 3.

#### Cómo se deshace

El paquete se desinstala desde Setup > Installed Packages (solo si ningún Flow activo lo usa). La multimoneda no tiene reversa documentada en el repositorio (**por confirmar**).

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-02: cargar los secretos del pipeline en GitHub y proteger la rama `main`

#### Id

RB-final-02

#### HU

Configuración base de CI/CD (misma HU de `RB-devops-01`). Reglas de `CONTRIBUTING.md` §3, §5 y §6.

#### ¿Por qué no viaja por metadata?

Los secretos y la protección de rama son configuración del repositorio de GitHub, no de la org de Salesforce, y no se versionan dentro del propio repositorio.
- [GitHub: secretos cifrados para Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
- [GitHub: reglas de protección de ramas](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

#### Prerrequisitos

- `RB-devops-01` ejecutado: usuario de integración con `DevOps_CICD_Deploy`, External Client App `DevOps External App` con JWT Bearer y el certificado público subido.
- Se tiene la llave privada correspondiente al certificado (no se pega en ningún archivo del repo).
- Quien ejecuta tiene permisos de administración del repositorio.

#### Org destino

Repositorio de GitHub del proyecto y la org que el pipeline despliega (Org Core).

#### Quién lo ejecuta

El administrador del repositorio.

#### Pasos exactos

1. Cargar los cuatro secretos (Settings > Secrets and variables > Actions > New repository secret), o con la CLI de GitHub, leyendo cada valor de un archivo local y nunca escribiéndolo en el historial:

   ```bash
   gh secret set ORG_JWT_KEY       < ruta/a/server.key
   gh secret set ORG_CLIENT_ID     # pega la Consumer Key de DevOps External App
   gh secret set ORG_USERNAME      # username del usuario de integración
   gh secret set ORG_INSTANCE_URL  # URL de la org destino
   ```

2. Proteger `main` (Settings > Branches > Branch protection rule para `main`):
   - Requerir pull request antes de fusionar, con **2 aprobaciones**.
   - Requerir que pasen los checks `Validar` (workflow `Validar PR`).
   - No permitir pushes directos. El pipeline es la única vía a la org (`CONTRIBUTING.md` §5).
3. Recordar a los autores: commits sin `Co-authored-by` de herramientas, mensajes `tipo(scope/frente): descripción`.
4. Para apuntar el pipeline a otra org (no la Core), repetir el paso 1 con los valores de esa org. No hay variables de GitHub que cambiar.

#### Resultado esperado y evidencia

Los cuatro secretos existen y `Validar PR` autentica con `sf org login jwt` sin error. Captura de la lista de secretos (solo nombres) y del check en verde.

#### Cómo se verifica

1. Abrir un PR de prueba que toque un archivo de `force-app/` y ver que «Validar PR» pasa por «Autenticar contra la org».
2. En Setup > Users > usuario de integración > Login History: `Login Type` = `Remote Access 2.0`, `Login Subtype` = `OAuth JWT Bearer`.
3. `gh secret list` muestra los cuatro nombres.

#### Cómo se deshace

Eliminar los secretos (`gh secret delete <NOMBRE>`) y quitar la regla de protección. Sin secretos el pipeline falla en la autenticación y no despliega nada.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-03: desplegar el proyecto completo por etapas en una org nueva (o re-desplegar la Core)

#### Id

RB-final-03

#### HU

Sin HU propia: es el procedimiento de despliegue completo. Se apoya en `RB-f2-03` (el chat va aparte porque el `Bot` debe existir) y en `RB-global-01` (orden de agentes). **El procedimiento está por confirmar** hasta ejecutarse en una org vacía.

#### ¿Por qué no viaja por metadata?

El pipeline despliega solo el delta entre dos commits (`sf sgd source delta`), no el árbol completo, y no activa Flows ni publica agentes. En una org nueva hace falta desplegar todo y en etapas, porque el `MessagingChannel` exige que el `Bot` ya exista.
- [sfdx-git-delta](https://github.com/scolladon/sfdx-git-delta)
- [sf project deploy start](https://developer.salesforce.com/docs/atlas.en-us.sfdx_cli_reference.meta/sfdx_cli_reference/cli_reference_project_commands_unified.htm)

#### Prerrequisitos

- Fase 0 completa (`RB-devops-01`, `RB-final-01`, `RB-final-02`, `RB-base-01`, `RB-base-02`).
- Copia local del repositorio en `origin/main` (commit `1ef99ec` o más reciente): `git fetch origin && git checkout main && git pull`.
- `sf` y el plugin `sfdx-git-delta`.
- Autorización de quien administra la org: en la Core el despliegue local solo se hace en una recuperación autorizada (`CONTRIBUTING.md` §4).

#### Org destino

Org nueva. Para la Core, solo re-despliegue autorizado.

#### Quién lo ejecuta

Quien despliega, con el administrador de la org presente.

#### Pasos exactos

1. Preparar el entorno y la copia de trabajo (nunca se commitea lo que se cambie aquí):

   ```bash
   export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true
   git switch -c despliegue-local-<alias>        # rama local solo para esta org
   mkdir -p /tmp/despliegue && rm -rf /tmp/despliegue/delta
   ```

2. **Calcular el manifest completo** con el árbol vacío de git como origen (esto es lo que se propone; **por confirmar**):

   ```bash
   sf sgd source delta \
     --to HEAD \
     --from 4b825dc642cb6eb9a060e54bf8d69288fbee4904 \
     --output-dir /tmp/despliegue/delta \
     --generate-delta \
     --ignore-whitespace \
     --ignore .sgdignore
   ```

   Alternativa si el plugin no acepta el árbol vacío: `sf project generate manifest --source-dir force-app --name /tmp/despliegue/delta/package/package.xml`.
3. **Etapa A, metadata base.** Quitar de `/tmp/despliegue/delta/package/package.xml` los tipos `AiAuthoringBundle`, `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet`, `Network`, `CustomSite`, `DigitalExperienceConfig` y `DigitalExperienceBundle`. Validar y desplegar:

   ```bash
   sf project deploy validate --manifest /tmp/despliegue/delta/package/package.xml --test-level NoTestRun --target-org <alias> --wait 60
   sf project deploy start    --manifest /tmp/despliegue/delta/package/package.xml --test-level NoTestRun --target-org <alias> --wait 60
   ```

   Si `validate` falla por el permiso `View All Pricebook2` u otro permiso de licencia, no hay solución en este paso: se registra en el Anexo D.
4. **Etapa B.** Ejecutar `RB-final-04` (usuarios agente) y `RB-final-05` (rol). Ejecutar `RB-final-06` (ajustes por org) sobre la copia local. Hacer `RB-final-07` (Knowledge y Data Library) si el bundle de F2 va a usar los Ids nuevos.
5. **Etapa C, bundles de agente.** Con la copia local ya ajustada:

   ```bash
   sf project deploy start \
     --metadata AiAuthoringBundle:Agente_F1_Captacion AiAuthoringBundle:Agente_F2_Atencion \
                AiAuthoringBundle:Agente_F3_OperacionClinica AiAuthoringBundle:Agente_F4_Fidelizacion \
                AiAuthoringBundle:Agente_Global_Huellitas \
     --test-level NoTestRun --target-org <alias> --wait 30
   ```

   Esto crea o sobrescribe el **borrador** de cada agente. Publicar y activar se hace en `RB-final-09`.
6. **Etapa E, Site y chat** (solo después de `RB-final-09`, porque el `Bot` ya existe):

   ```bash
   sf project deploy start \
     --metadata "Network:Huellitas Site 2" CustomSite:Huellitas_Site_2 \
                DigitalExperienceConfig:Huellitas_Site_21 DigitalExperienceBundle:site/Huellitas_Site_21 \
                Network:ESW_Huellitas_Chat_1796836782695 CustomSite:ESW_Huellitas_Chat_1796836782695 \
                DigitalExperienceConfig:ESW_Huellitas_Chat_17968367826951 \
                DigitalExperienceBundle:site/ESW_Huellitas_Chat_17968367826951 \
                MessagingChannel:Huellitas_Chat_Web EmbeddedServiceConfig:Huellitas_Chat_Web \
                BrandingSet:EmbeddedServiceConfig_BrandingSet_1a25bd1de7d \
     --test-level NoTestRun --target-org <alias> --wait 30
   ```

   Después, `RB-final-10`.
7. **Re-despliegue de la Core por el pipeline.** No se usa este procedimiento: se abre un PR con el cambio y el pipeline despliega el delta. Tras cualquier deploy que toque un `Network`, un `CustomSite` o un bundle de agente, repasar `RB-final-10` y `RB-final-09`, porque `main` guarda `UnderConstruction` en los dos `Network` y el borrador de los agentes se sobrescribe.

#### Resultado esperado y evidencia

Despliegues en estado `Succeeded` en las etapas A, C y E. Salida de `sf project deploy report` de cada etapa adjunta.

#### Cómo se verifica

Tabla 3.7 de este documento y el Anexo A.

#### Cómo se deshace

No hay despliegue reversible completo. Se restaura desde el estado anterior con un PR que revierta lo que corresponda; los Flows se desactivan (Anexo A.1) y los agentes se desactivan (`sf agent deactivate`). En una org nueva, se descarta la org.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-04: crear los cinco usuarios agente y asignarles licencias y permission sets

#### Id

RB-final-04

#### HU

Sin HU propia: consolida el paso de usuario de `RB-f1-02`, `RB-f2-agente`, `RB-f3-03`, `RB-f4-06` y `RB-global-01`. Decisiones: ADR-024 (permisos mínimos del agente) y ADR-025 (un agente global y un agente por frente).

#### ¿Por qué no viaja por metadata?

Un registro `User` es un dato de la org; la Metadata API no lo despliega. Tampoco viajan las asignaciones de permission sets, de licencias de permission set ni de grupos públicos. Los `.agent` solo guardan el nombre del usuario como texto en `default_agent_user`.
- [User (referencia de objetos)](https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/sforce_api_objects_user.htm)
- [PermissionSetAssignment](https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/sforce_api_objects_permissionsetassignment.htm)

#### Prerrequisitos

- Etapa A de `RB-final-03` desplegada: existen los permission sets `Huellitas_*`, el grupo `Huellitas_Orquestador_PSG` y los grupos `Grupo_Sede_*`.
- 5 licencias Einstein Agent libres (`RB-final-01`).
- Existe el permission set estándar `AgentforceServiceAgentUser`.
- Se decide el dominio de los usuarios. En la Core es `@huellitas-base.test`. El dominio `huellitas-core.test` ya existe en otra org de Salesforce y no sirve (`RB-f4-06`).

#### Org destino

Org destino de la fase 2.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Buscar el perfil y crear los cinco usuarios (perfil `Einstein Agent User`, licencia `Einstein Agent`). Sustituir `<dominio>` y `<correo-del-equipo>` (correo de servicio, no personal):

   ```bash
   PERFIL=$(sf data query -q "SELECT Id FROM Profile WHERE Name = 'Einstein Agent User'" -o <alias> --json | jq -r '.result.records[0].Id')
   crear() { sf data create record -o <alias> -s User -v "FirstName=Huellitas LastName='$1' Username=$2@<dominio> Email=<correo-del-equipo> Alias=$3 ProfileId=$PERFIL TimeZoneSidKey=America/Bogota LocaleSidKey=es_CO EmailEncodingKey=UTF-8 LanguageLocaleKey=es"; }
   crear "Agente F1 Captacion"      agente.f1.captacion    agf1
   crear "Agente F2 Atencion"       agente.f2.atencion     agf2
   crear "Agente F3 Operacion"      agente.f3.operacion    agf3
   crear "Agente F4 Fidelizacion"   agente.f4.fidelizacion agf4
   crear "Agente Global"            agente.global          agglob
   ```

   Los alias `agf1`, `agf2`, `agf3` y `agf4` salen de los RB de cada frente; el alias `agglob` del Global **no está en ningún RB** (por confirmar; cualquier alias libre sirve). El Last Name de F4 y Global puede cambiar; lo que debe coincidir es el **Username** con `default_agent_user` del `.agent`.
2. Asignar los permission sets (cada usuario) con `--on-behalf-of`:

   | Usuario | Permission sets y grupos |
   |---|---|
   | `agente.f1.captacion@<dominio>` | `AgentforceServiceAgentUser`, `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion` (`RB-f1-02`, `RB-f1-03`). **No** asignar `Huellitas_Agente`: la licencia Einstein Agent rechaza `ContactPointTypeConsent` |
   | `agente.f2.atencion@<dominio>` | `AgentforceServiceAgentUser`, `Huellitas_F2_Agente`, y ser miembro de los 6 `Grupo_Sede_*` |
   | `agente.f3.operacion@<dominio>` | `AgentforceServiceAgentUser`, `Huellitas_F3_Agente` |
   | `agente.f4.fidelizacion@<dominio>` | Licencias de permission set `Agentforce Service Agent User`, `Data Cloud` y `Einstein Prompt Templates`; permission set `AgentforceServiceAgentSecureBase`, `Huellitas_F4_Agente`; grupo `AgentforceServiceAgentUserPsg` (`RB-f4-06`) |
   | `agente.global@<dominio>` | `AgentforceServiceAgentUser`, `Huellitas_Global_Agente` y el grupo `Huellitas_Orquestador_PSG` (`RB-global-01`) |

   ```bash
   for U in agente.f1.captacion agente.f2.atencion agente.f3.operacion agente.f4.fidelizacion agente.global; do
     sf org assign permset -o <alias> --name AgentforceServiceAgentUser --on-behalf-of $U@<dominio>
   done
   sf org assign permset -o <alias> --name Huellitas_Agente_Cotizacion --on-behalf-of agente.f1.captacion@<dominio>
   sf org assign permset -o <alias> --name Huellitas_Agente_Captacion  --on-behalf-of agente.f1.captacion@<dominio>
   sf org assign permset -o <alias> --name Huellitas_F2_Agente         --on-behalf-of agente.f2.atencion@<dominio>
   sf org assign permset -o <alias> --name Huellitas_F3_Agente         --on-behalf-of agente.f3.operacion@<dominio>
   sf org assign permset -o <alias> --name Huellitas_F4_Agente         --on-behalf-of agente.f4.fidelizacion@<dominio>
   sf org assign permset -o <alias> --name Huellitas_Global_Agente     --on-behalf-of agente.global@<dominio>
   ```

   El grupo `Huellitas_Orquestador_PSG` y las licencias de permission set de F4 se asignan en Setup (Users > usuario > Permission Set Group Assignments / Permission Set License Assignments), como indican `RB-global-01` y `RB-f4-06`. Los miembros de las colas y de los grupos públicos de sede se agregan en `RB-base-04` (partes C y D).
3. Los usuarios agente **no inician sesión**: no enviar correo de bienvenida.
4. Alinear los `default_agent_user` de los cinco `.agent` con los usernames creados (`RB-final-06`).

#### Resultado esperado y evidencia

Cinco usuarios activos con perfil `Einstein Agent User` y sus permission sets. Evidencia: salida de la consulta de verificación.

#### Cómo se verifica

```bash
sf data query -q "SELECT Username, Profile.Name, IsActive, UserRole.Name FROM User WHERE Username LIKE 'agente.%' ORDER BY Username" -o <alias>
sf data query -q "SELECT Assignee.Username, PermissionSet.Name FROM PermissionSetAssignment WHERE Assignee.Username LIKE 'agente.%' AND PermissionSet.IsOwnedByProfile = false ORDER BY Assignee.Username" -o <alias>
```

Los cinco usuarios aparecen activos y con los permission sets de la tabla (la columna `UserRole.Name` queda vacía hasta `RB-final-05`).

#### Cómo se deshace

Un usuario no se borra: se desactiva (Setup > Users > desmarcar Active) y se quitan las asignaciones. Desactivarlo libera la licencia.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-05: asignar el rol `Agentes Huellitas` a los usuarios agente

#### Id

RB-final-05

#### HU

f2-s3 «Responder preguntas frecuentes» (`docs/hu/hu_f2_service.md`). Corrige y completa el paso 4 de `RB-f2-04`.

#### ¿Por qué no viaja por metadata?

El rol `Agentes Huellitas` **sí** viaja (`force-app/main/default/roles/Agentes_Huellitas.role-meta.xml`, sin jerarquía). La **asignación** del rol a cada usuario (`User.UserRoleId`) es un dato del usuario y no viaja. El permiso «Knowledge User» no se puede dar a un usuario con licencia Einstein Agent («Knowledge User is not allowed for this License Type»), así que el acceso a los artículos se resuelve con el rol.
- [Role (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_role.htm)

#### Prerrequisitos

- Etapa A de `RB-final-03` desplegada (existe el rol `Agentes Huellitas`).
- `RB-final-04` ejecutado: existen `agente.f2.atencion@<dominio>` y `agente.global@<dominio>`.
- Quien ejecuta tiene «Manage Users».

#### Org destino

Org destino de la fase 2.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Consultar el Id del rol y de los usuarios:

   ```bash
   ROL=$(sf data query -q "SELECT Id FROM UserRole WHERE Name = 'Agentes Huellitas'" -o <alias> --json | jq -r '.result.records[0].Id')
   echo $ROL
   ```

2. Asignar el rol a los usuarios agente de F2 y de Global (los dos que consultan Knowledge; el `default_agent_user` de Global ejecuta el retriever cuando delega a F2):

   ```bash
   for U in agente.f2.atencion agente.global; do
     USR=$(sf data query -q "SELECT Id FROM User WHERE Username = '$U@<dominio>'" -o <alias> --json | jq -r '.result.records[0].Id')
     sf data update record -s User -i $USR -v "UserRoleId=$ROL" -o <alias>
   done
   ```

3. Los usuarios de F1, F3 y F4 no necesitan rol para Knowledge (`RB-f4-06` los deja sin rol). No se les asigna.

#### Resultado esperado y evidencia

`UserRoleId` lleno en `agente.f2.atencion` y `agente.global`. Con el rol, el retriever devuelve artículos.

#### Cómo se verifica

```bash
sf data query -q "SELECT Username, UserRole.Name FROM User WHERE Username IN ('agente.f2.atencion@<dominio>','agente.global@<dominio>')" -o <alias>
```

Ambas filas con `UserRole.Name` = `Agentes Huellitas`. Prueba funcional: la pregunta 1 de la matriz de `RB-f2-04` («¿Cuántas horas de ayuno necesita mi perro antes de una cirugía?») responde «8 horas de ayuno…»; sin rol responde «No tengo esa información».

#### Cómo se deshace

`sf data update record -s User -i <Id> -v "UserRoleId=" -o <alias>` deja al usuario sin rol; el retriever vuelve a devolver vacío.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-06: ajustar los valores propios de la org en los bundles de agente y en el Flow del beneficio

#### Id

RB-final-06

#### HU

Sin HU propia: aplica a `RB-global-01` (paso 3), `RB-f2-04` (Data Library), `RB-f4-11` y `RB-f4-06`.

#### ¿Por qué no viaja por metadata?

Los archivos de `main` llevan los valores de la Core (Ids de org, retriever, segmento). Esos valores se generan en cada org y no son portables. En una org nueva se cambian **en la copia local** antes de desplegar los bundles; **no se commitean** (en `main` deben seguir los de la Core). Un deploy de los bundles desde `main` sobrescribe el borrador y deshace estos ajustes: se repiten antes de cada publicación.

#### Prerrequisitos

- `RB-final-04` ejecutado (usernames definidos).
- `RB-final-07` ejecutado, si se cambian los datos de la Data Library.
- Para el Flow del beneficio: `RB-final-14` hasta el paso del segmento publicado (**este cambio se hace después de la fase 5**; hasta entonces `FL_F4_ConsultarBeneficio` devuelve `NO_ELEGIBLE` o `ERROR`).

#### Org destino

Org nueva.

#### Quién lo ejecuta

Quien despliega.

#### Pasos exactos

1. Obtener el Id de org de 15 caracteres:

   ```bash
   ORG15=$(sf data query -q "SELECT Id FROM Organization" -o <alias> --json | jq -r '.result.records[0].Id' | cut -c1-15)
   echo $ORG15
   ```

2. En `Agente_Global_Huellitas.agent`, en los cuatro `target: "agentforce://X00Dg800000U88Tl_<Agente>"`, sustituir `00Dg800000U88Tl` por `$ORG15` (conservar la `X` delante):

   ```bash
   sed -i.bak "s/X00Dg800000U88Tl_/X${ORG15}_/g" force-app/main/default/aiAuthoringBundles/Agente_Global_Huellitas/Agente_Global_Huellitas.agent
   ```

3. En los cinco `.agent`, sustituir `@huellitas-base.test` por el dominio elegido en `RB-final-04` si es distinto:

   ```bash
   sed -i.bak "s/@huellitas-base.test/@<dominio>/g" force-app/main/default/aiAuthoringBundles/*/*.agent
   ```

4. En `Agente_F2_Atencion.agent`, sustituir `rag_feature_config_id` (línea `ARFPC_1JDg8000007bnKHGAY`) y el `target: "retriever://KA_Huellitas_Preguntas_Frecuentes_1Cx_8Tlce90e6e0"` por los valores nuevos que entrega `RB-final-07`. Dejar `citations_enabled: False`.
5. (Tras la fase 5) En `FL_F4_ConsultarBeneficio.flow-meta.xml` sustituir el Id del segmento (`1sgg8000000iXTJ`) y la tabla de membresía (`ssotIndividualIrhi_Unified_SM_17973738__dlm`) por los de la org nueva. Si el Flow ya estaba activo, el cambio crea una nueva versión (vuelve a `RB-final-08`).
6. Revisar con `git diff` que solo cambió lo anterior. **No** commitear. Antes de volver a la Core, `git checkout -- force-app` restaura los valores de `main`.

#### Resultado esperado y evidencia

Los `.agent` contienen los valores de la org nueva y `sf agent validate authoring-bundle` pasa. Evidencia: `git diff --stat` y la salida de `validate`.

#### Cómo se verifica

```bash
grep -n "agentforce://" force-app/main/default/aiAuthoringBundles/Agente_Global_Huellitas/Agente_Global_Huellitas.agent
grep -n "rag_feature_config_id\|retriever://\|default_agent_user" force-app/main/default/aiAuthoringBundles/*/*.agent
for A in Agente_F1_Captacion Agente_F2_Atencion Agente_F3_OperacionClinica Agente_F4_Fidelizacion Agente_Global_Huellitas; do
  sf agent validate authoring-bundle --api-name $A -o <alias>
done
```

#### Cómo se deshace

`git checkout -- force-app/main/default/aiAuthoringBundles force-app/main/default/flows/FL_F4_ConsultarBeneficio.flow-meta.xml` y borrar los `.bak`.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-07: crear o ajustar la Data Library de preguntas frecuentes y cargar los artículos de Knowledge

#### Id

RB-final-07

#### HU

f2-s3 «Responder preguntas frecuentes» (`docs/hu/hu_f2_service.md`). Complementa `RB-f2-04`.

#### ¿Por qué no viaja por metadata?

Los artículos de Knowledge son registros. La Data Library «Huellitas Preguntas Frecuentes», su índice de búsqueda híbrida y el retriever generan Ids propios de cada org: `rag_feature_config_id` (`ARFPC_*`) y el nombre del retriever. No son portables entre orgs; en la Core son `ARFPC_1JDg8000007bnKHGAY` y `retriever://KA_Huellitas_Preguntas_Frecuentes_1Cx_8Tlce90e6e0`.
- [Agentforce Data Library](https://help.salesforce.com/s/articleView?id=ai.data_library.htm)

#### Prerrequisitos

- Knowledge activo con Español (`es`) (`RB-final-01`).
- Etapa A desplegada (incluye `datacategorygroups/Sede`, el tipo de registro `SDO_Knowledge_FAQ` y los permission sets con `dataspaceScopes`).
- `RB-final-05` ejecutado (rol asignado a F2 y Global).
- Data 360 activo con el espacio `default`.

#### Org destino

Org nueva o la Core si se rehace la librería.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. **Artículos FAQ** (Setup > Knowledge > pestaña Knowledge, o Data Loader). Tipo de registro `SDO_Knowledge_FAQ`, idioma `es`. Campos: `Title`, `FAQ_Question__c`, `FAQ_Answer__c`; categoría de datos `Sede` = `Todas` o la sede concreta (`Chapinero`, `Chia`, `Laureles`, `Envigado`, `San_Fernando`, `Cabecera`). **Publicar** (`PublishStatus = Online`) con **`IsVisibleInPkb = true`**. Mínimo, los dos artículos de la prueba de humo: «ayuno antes de una cirugía» (8 horas, sede `Todas`) y «parqueadero» de la sede Cabecera (hay parqueadero).
2. **Crear la Data Library por CLI** (el retriever y el `rag_feature_config_id` salen nuevos en cada org):

   ```bash
   export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true
   sf agent adl create --help
   ```

   Usar el nombre `Huellitas Preguntas Frecuentes`, fuente Knowledge y los campos `Title`, `FAQ_Question__c`, `FAQ_Answer__c` (los valores de `RB-f2-04` paso 3). Las banderas exactas del comando se confirman con `--help` (**por confirmar**: el repositorio no las documenta). Anotar el `rag_feature_config_id` y el retriever que devuelve el comando.
3. Esperar a que el índice (`Search Index`) en Data 360 esté en estado `READY`.
4. Poner los Ids nuevos en `Agente_F2_Atencion.agent` (`RB-final-06`, paso 4). F2 consulta **solo** el retriever `Preguntas_Huellitas` con `enableCitations = False` y no usa la acción estándar `AnswerQuestionsWithKnowledge`. Dejar «Show sources» desmarcado.
5. Verificar que el permission set `Huellitas_F2_Agente` y `Huellitas_Global_Agente` (ya con `dataspaceScopes` del espacio `default`, nivel `ALL`/`BY_POLICY`) están asignados a F2 y a Global. Solo si la prueba falla con los Flows ya publicados, revisar además los permission sets `NextGen_*_Permissions` que genera Agentforce (`RB-f2-04` paso 4: **por confirmar** si hace falta tocarlos, porque los permission sets del repo ya traen el espacio de datos).
6. Si se rehace la librería en la Core: el borrador de F2 en la org queda con los Ids viejos hasta desplegar el bundle; seguir `RB-final-09` (publicar y activar F2 y Global, en ese orden).

#### Resultado esperado y evidencia

Librería creada, índice `READY`, artículos publicados en `es`, bundle de F2 con los Ids de la org. Evidencia: salida del comando de creación (sin tokens), captura del índice y consulta de artículos.

#### Cómo se verifica

```bash
sf data query -q "SELECT Id, Title, Language, PublishStatus, IsVisibleInPkb FROM Knowledge__kav WHERE PublishStatus = 'Online'" -o <alias>
sf agent preview start -o <alias> -n Agente_F2_Atencion
```

Con `sf agent preview send`, «¿Cuántas horas de ayuno necesita mi perro antes de una cirugía?» → «8 horas de ayuno…» sin «Sources». Si en la prueba la búsqueda falla, el agente crea una `Task` real «Retomar conversación»; borrarla.

#### Cómo se deshace

Archivar los artículos (`PublishStatus = Archived`) y, si hace falta, eliminar la librería en Setup > Agentforce Data Library. F2 vuelve a responder «No tengo esa información».

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-08: activar los 35 Flows en bloque y en orden

#### Id

RB-final-08

#### HU

Sin HU propia. Es el consolidado de `RB-base-05`, `RB-f2-flows`, `RB-f1-01`, `RB-f1-03`, `RB-f1-04`, `RB-f1-05`, `RB-f3-01`, `RB-f3-02`, `RB-f4-07`, `RB-f4-08`, `RB-f4-09` y `RB-f4-11`. **No los reemplaza**: cada uno conserva sus prerrequisitos de datos y sus pruebas.

#### ¿Por qué no viaja por metadata?

Los Flows llegan por el pipeline con `<status>Draft</status>` (31 de 35) para que nadie ejecute un Flow a medias; activarlos es un paso manual. Un Flow solo puede ser acción de Agentforce cuando está activo. Cuatro Flows traen `Active` en el XML de `main` (`Cita_ConsultarProximas`, `Contacto_EnviarCodigo`, `Contacto_VerificarCodigo`, `Puntos_Consultar`); aun así se verifican.
- [Flow (Metadata API): campo `status`](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_visual_workflow.htm)
- [FlowDefinition (Tooling API)](https://developer.salesforce.com/docs/atlas.en-us.api_tooling.meta/api_tooling/tooling_api_objects_flowdefinition.htm)

#### Prerrequisitos

- Etapa A desplegada y `RB-final-01` (paquete `SvcCopilotTmpl`) hecho.
- `RB-base-03` (sedes), `RB-f1-03` (horario, festivos, propósitos, colas) y `RB-f2-reclamos` pasos 1 a 8 (entitlement, cuenta interna, desactivar `SDO_Service_Case_Creation` y `SDO_Service_Set_Default_Entitlement_on_Case`) ejecutados **antes** de activar los Flows de reclamos.
- Quien ejecuta tiene «Manage Flow».
- `jq` instalado.

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org, tras el despliegue de la etapa A.

#### Pasos exactos

1. Lista ordenada (primero los Flows que otros llaman; orden de `RB-f1-03`, `RB-base-05` y `RB-f2-flows`). Son 35:

   | Grupo | Flows, en orden |
   |---|---|
   | Base | `Telefono_Normalizar`, `Fecha_CalcularDiaHabil`, `Consentimiento_Registrar`, `Notificacion_AvisarCola`, `Hogar_ListarPorContacto`, `Contacto_BuscarPorCelular` |
   | F2 | `Cita_HorariosDelDia`, `Cita_AsignarColaSede`, `Cita_ConsultarHorariosLibres`, `Fecha_ObtenerHoy`, `Pendiente_RetomarConversacion`, `Mascota_ListarPorContacto`, `Cita_Agendar`, `Cita_ConsultarProximas`, `Cita_Cancelar`, `Cita_Mover`, `Sede_ConsultarUrgencias`, `Urgencia_AvisarGuardia`, `Urgencia_AvisarAdministradora`, `Caso_AsignarColaSede`, `Reclamos_CompletarHitoPrimeraRespuesta`, `Reclamo_AsignarAvisoAdministradora`, `Caso_Registrar` |
   | F1 | `Plan_Cotizar`, `Lead_RegistrarInteresado`, `Lead_RegistrarSolicitudAsesor`, `Lead_RegistrarEmpresa` |
   | F3 | `Mascota_Registrar`, `Vacuna_Consultar` |
   | F4 | `Puntos_Consultar`, `Canje_Crear`, `FL_F4_RegistrarOptOut`, `FL_F4_ConsultarBeneficio` |
   | Verificación del chat | `Contacto_EnviarCodigo`, `Contacto_VerificarCodigo` |

2. Activar por Tooling API (hecho verificado 2; `N` = número de la versión que se activa; `N = 0` desactiva):

   ```bash
   export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true
   ORG=<alias>
   ORDEN="Telefono_Normalizar Fecha_CalcularDiaHabil Consentimiento_Registrar Notificacion_AvisarCola Hogar_ListarPorContacto Contacto_BuscarPorCelular \
   Cita_HorariosDelDia Cita_AsignarColaSede Cita_ConsultarHorariosLibres Fecha_ObtenerHoy Pendiente_RetomarConversacion Mascota_ListarPorContacto \
   Cita_Agendar Cita_ConsultarProximas Cita_Cancelar Cita_Mover Sede_ConsultarUrgencias Urgencia_AvisarGuardia Urgencia_AvisarAdministradora \
   Caso_AsignarColaSede Reclamos_CompletarHitoPrimeraRespuesta Reclamo_AsignarAvisoAdministradora Caso_Registrar \
   Plan_Cotizar Lead_RegistrarInteresado Lead_RegistrarSolicitudAsesor Lead_RegistrarEmpresa Mascota_Registrar Vacuna_Consultar \
   Puntos_Consultar Canje_Crear FL_F4_RegistrarOptOut FL_F4_ConsultarBeneficio Contacto_EnviarCodigo Contacto_VerificarCodigo"

   for F in $ORDEN; do
     ID=$(sf data query --use-tooling-api -q "SELECT Id FROM FlowDefinition WHERE DeveloperName='$F'" -o $ORG --json | jq -r '.result.records[0].Id')
     N=$(sf data query --use-tooling-api -q "SELECT VersionNumber FROM Flow WHERE Definition.DeveloperName='$F' ORDER BY VersionNumber DESC LIMIT 1" -o $ORG --json | jq -r '.result.records[0].VersionNumber')
     echo "== $F  (Id=$ID, versión=$N)"
     sf api request rest "/services/data/v68.0/tooling/sobjects/FlowDefinition/$ID" -X PATCH \
       -b "{\"Metadata\":{\"activeVersionNumber\":$N}}" -H "Content-Type:application/json" -o $ORG
   done
   ```

   El comando `sf api request rest ... PATCH` es el verificado; las dos consultas que obtienen `ID` y `N` y el bucle son una **composición nuestra** (**por confirmar** en una org de prueba). Si algún Flow falla, el bucle continúa; revisar la salida y repetir ese Flow.
3. Si un Flow falla por un subflujo inactivo, activar primero el subflujo (el orden de la lista ya lo respeta) o por un permiso/dato faltante, ir a su RB (`RB-f2-flows` prerrequisitos).
4. Desactivar si hace falta (por ejemplo los Flows de la plantilla de la org):

   ```bash
   ID=$(sf data query --use-tooling-api -q "SELECT Id FROM FlowDefinition WHERE DeveloperName='SDO_Service_Case_Creation'" -o $ORG --json | jq -r '.result.records[0].Id')
   sf api request rest "/services/data/v68.0/tooling/sobjects/FlowDefinition/$ID" -X PATCH -b '{"Metadata":{"activeVersionNumber":0}}' -H "Content-Type:application/json" -o $ORG
   ```

5. Por UI, como alternativa: Setup > Flows > abrir el Flow > versión más reciente > Activate (`RB-base-05`).

#### Resultado esperado y evidencia

Los 35 Flows con una versión `Active`. Evidencia: salida de la consulta de verificación.

#### Cómo se verifica

```bash
sf data query --use-tooling-api -q "SELECT Definition.DeveloperName, VersionNumber, Status FROM Flow WHERE Status = 'Active' ORDER BY Definition.DeveloperName" -o <alias>
```

Deben salir 35 filas (los Flows de los paquetes y de la plantilla de la org pueden sumar otros). Para un Flow concreto, la consulta de `RB-base-05`. Prueba funcional de cada grupo: los apartados «Cómo se verifica» de `RB-base-05`, `RB-f2-flows`, `RB-f4-07`, `RB-f4-08` y `RB-f4-09`.

#### Cómo se deshace

Repetir el `PATCH` con `activeVersionNumber` en `0` para cada Flow, en orden inverso al de la lista. Mientras estén inactivos, los agentes no pueden usar sus acciones.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-09: publicar y activar los cinco agentes en el orden correcto

#### Id

RB-final-09

#### HU

Propuesta de orquestación multiagente v3 y ADR-025. Consolida el orden de `RB-global-01` (paso 5) y los pasos de publicación de `RB-f1-02`, `RB-f1-04`, `RB-f1-05`, `RB-f2-agente`, `RB-f3-03`, `RB-f4-08`, `RB-f4-09`, `RB-f4-11`.

#### ¿Por qué no viaja por metadata?

El pipeline despliega el **borrador** del `AiAuthoringBundle`. Al **publicar**, Salesforce genera el `Bot`, el `BotVersion` y el `GenAiPlannerBundle` con Ids propios de cada org; publicar y activar es estado de la org. Global queda fijado a las versiones activas de sus agentes conectados: activar una versión nueva de un conectado falla mientras Global esté activo. Las variables que Global pasa a un conectado (por ejemplo `Canal`) deben existir como `visibility: "External"` en el agente destino **ya publicado**; si no, el Builder marca «has no variables defined» o «The input … doesn't match any variable».
- [Agentforce: publicar y activar un agente](https://help.salesforce.com/s/articleView?id=ai.agent_builder_publish.htm)

#### Prerrequisitos

- Usuarios creados (`RB-final-04`), rol asignado (`RB-final-05`), Flows activos (`RB-final-08`), Data Library y Knowledge (`RB-final-07`), ajustes por org hechos (`RB-final-06`).
- Bundles desplegados (`RB-final-03` etapa C). Un deploy del bundle desde `main` sobrescribe el borrador: si se desplegó de nuevo, repetir `RB-final-06` antes de publicar.
- `SF_DISABLE_LOG_FILE=true` y `SF_DISABLE_TELEMETRY=true`.
- Permission set `Huellitas_Global_Agente` y estándar `AgentforceServiceAgentUser` asignados al usuario de Global.

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Estado actual de la Core (17-dic-2026): F1 v2, F2 v4, F3 v1, F4 v1 y Global v4 activos. En `main`, Global trae además `additional_parameter__disabled_topics: "Reverse_Engineering"` y `additional_parameter__safety_classifier_prompt_version: "v1"` que **aún no están publicados** en la Core (se publican con una versión nueva de Global).
2. Si Global está activo, desactivarlo primero:

   ```bash
   export SF_DISABLE_LOG_FILE=true SF_DISABLE_TELEMETRY=true
   ORG=<alias>
   sf agent deactivate --api-name Agente_Global_Huellitas -o $ORG
   ```

3. Validar, publicar y activar los agentes conectados (en una org nueva, los cuatro; en la Core, solo los que cambian). **Siempre con `--version`**: sin él, `sf agent activate` abre un selector interactivo y falla en scripts.

   ```bash
   for A in Agente_F1_Captacion Agente_F2_Atencion Agente_F3_OperacionClinica Agente_F4_Fidelizacion; do
     sf agent validate authoring-bundle --api-name $A -o $ORG
     sf agent publish authoring-bundle --api-name $A --skip-retrieve -o $ORG
     V=$(sf data query -q "SELECT VersionNumber FROM BotVersion WHERE BotDefinition.DeveloperName='$A' ORDER BY VersionNumber DESC LIMIT 1" -o $ORG --json | jq -r '.result.records[0].VersionNumber')
     sf agent activate --api-name $A --version $V -o $ORG
   done
   ```

   `--skip-retrieve` evita que la publicación sobrescriba los Flows locales (`Cita_ConsultarProximas`, `Contacto_BuscarPorCelular`, `Pendiente_RetomarConversacion`); si pasa, restaurar con `git checkout --` (`RB-global-01`).
4. Publicar y activar Global (después de los conectados):

   ```bash
   sf agent validate authoring-bundle --api-name Agente_Global_Huellitas -o $ORG
   sf agent publish authoring-bundle --api-name Agente_Global_Huellitas --skip-retrieve -o $ORG
   V=$(sf data query -q "SELECT VersionNumber FROM BotVersion WHERE BotDefinition.DeveloperName='Agente_Global_Huellitas' ORDER BY VersionNumber DESC LIMIT 1" -o $ORG --json | jq -r '.result.records[0].VersionNumber')
   sf agent activate --api-name Agente_Global_Huellitas --version $V -o $ORG
   ```

5. Orden resumido: **desactivar Global → publicar y activar F1, F2 (y F3/F4 si cambian) → publicar y activar Global**. Orden de los `connected_subagent` y `actions` de Global: `(F3, F2, F4, F1)` (evita falsos positivos de Prompt Defense en F3; no se cambia).
6. Prueba rápida por CLI del orquestador (chat web):

   ```bash
   sf agent preview start --authoring-bundle Agente_Global_Huellitas --use-live-actions \
     --context-variables-json '[{"name":"$Context.EndUserMessageType","type":"Text","value":"EmbeddedMessaging"}]' -o $ORG
   ```

   En Live Test del Builder, pulsar **Reset Simulator** después de activar una versión nueva.
7. Crear las pruebas del Testing Center una vez publicados: `RB-final-15`.

#### Resultado esperado y evidencia

Los cinco agentes con una versión `Active`. Evidencia: salida de la consulta de versiones.

#### Cómo se verifica

```bash
sf data query -q "SELECT BotDefinition.DeveloperName, VersionNumber, Status FROM BotVersion ORDER BY BotDefinition.DeveloperName, VersionNumber DESC" -o <alias>
```

Cada agente tiene su versión más alta en `Active` (las anteriores quedan `Inactive`).

#### Cómo se deshace

`sf agent deactivate --api-name Agente_Global_Huellitas -o <alias>` o reactivar la versión anterior con `sf agent activate --api-name <Agente> --version <N-1> -o <alias>`. Para revertir un conectado, desactivar Global primero.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-10: dejar el sitio técnico del chat en `Live`, publicado, con la whitelist de iframes, y verificar el remitente de correo

#### Id

RB-final-10

#### HU

f2-extra «El Site y su chat con el logo, los colores y la tipografía de Huellitas» (`docs/hu/hu_f2_service.md`) y chat web de f2-s1. Complementa `RB-f2-03` (sección G). ADR-029.

#### ¿Por qué no viaja por metadata?

El dominio de la org tiene **dos sitios**: el real `Huellitas Site 2` (ruta `/HuellitasClinicaVeterinaria`, público y sin login) y el técnico de Embedded Messaging `ESW_Huellitas_Chat_<id>` (ruta `/ESWHuellitasChat1796836782695`, que ocupa la raíz del dominio y se ve **en blanco por diseño**). En `main`, los dos `Network` están en `UnderConstruction`; el estado `Live` y la publicación (`sf community publish`) son acciones de la org. El `CustomSite` técnico en `main` **no** trae `siteIframeWhiteListUrls`. La dirección remitente del `Network` exige verificar el correo (Salesforce envía un mensaje de verificación). El CMS, el branding, el Head Markup («Pedir una cita») y el título de la pestaña se configuran en Experience Builder.
- [Network (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_network.htm)
- [CustomSite (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_customsite.htm)
- [Configurar un deployment de Enhanced Web Chat en un sitio de Experience Builder](https://help.salesforce.com/s/articleView?id=service.miaw_deployment_experience_builder.htm&type=5)

#### Prerrequisitos

- Agentes activos (`RB-final-09`), con `Agente_Global_Huellitas` al frente del canal.
- Etapa E desplegada: Site, sitio técnico, `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet`.
- Las imágenes de la ficha de marca (`docs/manuales/ficha-de-marca-huellitas.md`) subidas al CMS «Huellitas» y sus claves cambiadas en la Home, el Theme Layout y el `BrandingSet` (`RB-f2-03` punto 1).
- Una dirección de correo de la empresa que pueda recibir el correo de verificación.
- «Create and Setup Experiences», «Customize Application» y «Modify Metadata Through Metadata API Functions».

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Armar el Site y el chat con `RB-f2-03` pasos A a F (Home, componente Embedded Messaging con el deployment `Huellitas_Chat_Web`, Enhanced Service URL y Site Endpoint de la org nueva, Trusted Sites for Scripts, CORS, acceso de invitados, Head Markup del botón «Pedir una cita», branding del chat y publicación del deployment).
2. **Remitente del correo.** En el `Network` de los dos sitios, cambiar `emailSenderAddress` por una dirección de la empresa verificada (Setup > Organization-Wide Addresses). Salesforce envía un **correo de verificación** a la dirección: abrir el enlace (puede caer en spam). Sin verificar, los correos del sitio no salen.
3. **Network técnico en `Live` y publicado:**

   ```bash
   sf community publish --name ESW_Huellitas_Chat_<id> -o <alias>
   sf community publish --name "Huellitas Site 2" -o <alias>
   sf data query -q "SELECT Name, Status, UrlPathPrefix FROM Network" -o <alias>
   ```

   Cada `Network` debe quedar en `Live`. Si sigue `UnderConstruction`, activarlo en Setup > Digital Experiences > Administration > Settings > Activate.
4. **Whitelist de iframes.** Retrieve del `CustomSite` técnico, agregar la URL del Site real y desplegar:

   ```bash
   sf project retrieve start --metadata CustomSite:ESW_Huellitas_Chat_<id> -o <alias>
   ```

   ```xml
   <siteIframeWhiteListUrls>
       <url>https://<dominio-de-la-org>.my.site.com</url>
   </siteIframeWhiteListUrls>
   ```

   ```bash
   sf project deploy validate --metadata CustomSite:ESW_Huellitas_Chat_<id> -o <alias>
   sf project deploy start    --metadata CustomSite:ESW_Huellitas_Chat_<id> -o <alias>
   sf project retrieve start  --metadata CustomSite:ESW_Huellitas_Chat_<id> -o <alias>   # volver a bajar para comprobar
   ```

   Sin este bloque, `sitecontext.min.html` responde con `content-security-policy: frame-ancestors ;` (vacío) y el chat no se dibuja. Como el `CustomSite` de `main` no trae el bloque, un nuevo deploy de ese archivo desde el pipeline **puede quitarlo** (**por confirmar**): repetir este paso tras cualquier deploy del sitio técnico.
5. **Título de la pestaña.** En Experience Builder > Settings > General, cambiar «Welcome to LWC Communities!» por el título de Huellitas y publicar.
6. Probar siempre en la URL del Site real (`https://<dominio>/HuellitasClinicaVeterinaria/`), nunca en la raíz del dominio.

#### Resultado esperado y evidencia

El Site abre sin login con logo, título, botón «Pedir una cita» y foto; el ícono del chat aparece abajo a la derecha; el chat se renderiza y responde. Evidencia: capturas a 1280 px y a 360 px, con el chat cerrado y abierto; respuesta del `curl` del paso Cómo se verifica.

#### Cómo se verifica

```bash
curl -sI https://<dominio>/ESWHuellitasChat1796836782695/assets/htdocs/sitecontext.min.html | grep -i frame-ancestors
```

La respuesta debe mostrar el dominio del Site, no `frame-ancestors ;`. Luego: ventana de incógnito, `Cmd + Shift + R`, pulsar «Pedir una cita» y escribir «hola». En la consola del navegador, `embeddedservice_bootstrap.brandingData` muestra el branding publicado.

#### Cómo se deshace

Volver el `Network` a `UnderConstruction` (Setup > Digital Experiences > Administration), quitar el bloque `siteIframeWhiteListUrls` y el componente Embedded Messaging, y publicar. Si se reemplaza un Site anterior, no apagarlo hasta verificar el nuevo.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-11: comprobar el correo del código de verificación del chat web (problema abierto)

#### Id

RB-final-11

#### HU

Verificación de identidad en el chat web (`Verificar_Chat` de `Agente_Global_Huellitas`, ver `RB-global-01`, sección «Verificación»).

#### ¿Por qué no viaja por metadata?

El código lo manda el paquete `SvcCopilotTmpl` (Flow `SvcCopilotTmpl__SendVerificationCode`) con la acción emailSimple; el paquete no es del repo y el comportamiento del envío depende del usuario que ejecuta el Flow y de la entrega de correo de la org. Esto es un **problema conocido y por resolver** en la Core: los correos enviados por el usuario agente no llegan, mientras que los enviados por el administrador sí. No se ha determinado la causa.
- [Flow de acción: Send Email](https://help.salesforce.com/s/articleView?id=platform.flow_ref_elements_actions_emailsimple.htm&type=5)

#### Prerrequisitos

- `RB-final-01` (paquete instalado) y `RB-final-08` (`Contacto_EnviarCodigo` y `Contacto_VerificarCodigo` activos).
- `Agente_Global_Huellitas` activo y chat web funcionando (`RB-final-10`).
- Un contacto de prueba con correo propio (que sea de la prueba, no de una persona del equipo en la semilla).

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Verificar el acceso de entrega de correo: Setup > Email > Deliverability > **Access level** = `All email`. (Es una comprobación estándar de Salesforce; **no está documentada en el repo** como causa del problema.)
2. Desde el chat web, pedir una acción que exija verificación («quiero ver mis citas») con el celular del contacto de prueba y esperar el correo con el código.
3. Si el correo **no llega**: comprobar la bandeja de spam, y comparar enviando un correo de prueba desde el administrador (Setup > Email > Test Deliverability).
4. Registrar el resultado en la fila «Correo del código» del Anexo D. Si el correo del usuario agente no llega pero el del administrador sí, **dejar el caso como abierto**; el diagnóstico no se ha hecho y no se documenta ninguna causa.
5. Mientras esté abierto, la verificación del chat web puede probarse con el camino de quien no tiene correo (confirmación con el nombre de una mascota o una fecha de cita) o con el celular de WhatsApp (`RB-global-02`), que no pide código.

#### Resultado esperado y evidencia

Un correo con el código llega a la bandeja del contacto de prueba y el agente confirma la identidad. Evidencia: captura del chat. Si no llega: registrar «abierto».

#### Cómo se verifica

```bash
sf data query -q "SELECT Id, Subject, Status, Description FROM Task WHERE Subject LIKE '%verificación%' ORDER BY CreatedDate DESC LIMIT 5" -o <alias>
```

(El asunto exacto de la Task que crea `Contacto_EnviarCodigo` se confirma en el Flow; **por confirmar**.) Cada código guarda su clave en `Task.Description` con el formato `clave|intentos` y se cierra al usarse; vale 10 minutos.

#### Cómo se deshace

No cambia datos de la org más allá de las `Task` de prueba. Cerrar o borrar las `Task` de verificación creadas durante la prueba.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica] (o «abierto»)

---

### Paso manual RB-final-12: asignar el permission set temporal de carga de datos (`Temp_Carga_Datos`)

#### Id

RB-final-12

#### HU

Sin HU propia: sirve a `RB-final-13` (semilla), `RB-base-03`, `RB-f1-01`, `RB-f2-02` y `RB-f3-02`.

#### ¿Por qué no viaja por metadata?

Los campos nuevos que despliega el pipeline quedan **ocultos al administrador** (seguridad a nivel de campo): nadie tiene permiso hasta asignarlo. Para cargar datos hace falta un permission set **temporal** con lectura y edición de los campos del proyecto. Es temporal a propósito: no va al repositorio y se retira en `RB-final-16`.
- [PermissionSet (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_permissionset.htm)

#### Prerrequisitos

- Etapa A desplegada.
- Quien ejecuta tiene «Manage Users» y «Customize Application».
- El usuario de la CLI que va a cargar tiene **Modify All Data** (el script de la semilla aborta si no lo tiene).

#### Org destino

Org nueva o la Core, mientras se cargan datos.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Crear `Temp_Carga_Datos` (Setup > Permission Sets > New, sin licencia). Debe dar lectura y edición de los objetos y los campos que usa el script: `Sede__c`, `Mascota__c`, `Cita__c`, `Umbral_Nivel__c`, `Vacuna_Aplicada__c`, y los campos de `Contact` (`Puntos_Muestra__c` …), `Asset` (`Valor_Mensual__c`, `Mascota__c`), `Product2` (`Puntos_Canje__c`), `Account`, `Individual`, `ContactPointTypeConsent` y `DataUsePurpose`. La lista exacta sale de `REQUISITOS` en `scripts/sdo/cargar-semilla.mjs`.
2. Asignarlo al usuario de la CLI:

   ```bash
   sf org assign permset --name Temp_Carga_Datos -o <alias>
   ```

3. Comprobar que el usuario ve los campos:

   ```bash
   sf data query -q "SELECT Id, Codigo__c, Ciudad__c, Cola__c FROM Sede__c LIMIT 1" -o <alias>
   ```

4. El permission set solo existe en la org: no se guarda en `force-app/` ni se commitea.

#### Resultado esperado y evidencia

El usuario de la CLI lee y escribe todos los campos de la semilla. Evidencia: la consulta anterior sin error de campo.

#### Cómo se verifica

La simulación del script termina sin `[ERROR]` de campos faltantes (`node scripts/sdo/cargar-semilla.mjs --org <alias>`).

#### Cómo se deshace

`RB-final-16`: quitar la asignación y borrar `Temp_Carga_Datos`.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-13: cargar la semilla de datos con `cargar-semilla.mjs`

#### Id

RB-final-13

#### HU

f4-s1 a f4-s4 (puntos, beneficio, canje, opt-out) y datos de apoyo de F2 y F3. Ver `scripts/sdo/README.md`.

#### ¿Por qué no viaja por metadata?

La semilla son registros (hogares, contactos, mascotas, planes, citas atendidas, consentimientos, catálogo y umbrales), no metadata. El script los crea con la CLI y es **idempotente**: cada registro se busca por clave natural y, si existe, no se vuelve a insertar.
- [Bulk API 2.0: preparar archivos CSV](https://developer.salesforce.com/docs/atlas.en-us.api_asynch.meta/api_asynch/datafiles_prepare_csv.htm)

#### Prerrequisitos

- Node.js 24 o superior (`node --version`).
- `sf` autenticada contra la org (`sf org display --target-org <alias>`); el script nunca usa el target-org por defecto.
- El usuario de la CLI tiene **Modify All Data** y `RB-final-12` ejecutado.
- Repositorio actualizado a `origin/main` y desplegado (el script avisa si el repo local está atrás).
- Moneda COP activa (`RB-final-01`): si la org es multimoneda y COP no está activa, el script aborta antes de escribir.
- Org de tipo `Developer Edition` o `Enterprise Edition`.
- La cuenta interna `Huellitas (interna)` como `Business_Account` (los tipos `Empresa` y `Hogar` pueden no estar disponibles para el usuario de la CLI; `RB-f2-reclamos` paso 5).

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. **Simular** (siempre primero; no escribe nada):

   ```bash
   node scripts/sdo/cargar-semilla.mjs --org <alias>
   ```

2. Revisar el log (`scripts/sdo/logs/cargar-semilla-<alias>-<fecha>.log`) y la tabla `=== RESUMEN ===`: `[CREAR]`, `[EXISTE]`, `[OMITIR]`, `[BLOQUEADO]`, `[ADVERTENCIA]`.
3. **Ejecutar** solo tras revisar la simulación:

   ```bash
   node scripts/sdo/cargar-semilla.mjs --org <alias> --ejecutar
   ```

   Pasos internos, en orden: `Sedes`, `Catalogo`, `Planes`, `Bulto`, `Precios`, `Umbral`, `Hogares`, `Contactos`, `Mascotas`, `Individuos`, `Asset`, `Cita`, `Propositos`, `Consentimientos`. Para repetir uno: `--solo <Paso>` (por ejemplo `--solo Umbral`).
4. Valores de la semilla (aprobados): moneda `COP`; `Umbral_Nivel__c` `UNICO` con Plata 30 / Oro 60 y descuentos 5 / 10 / 15 %; cita atendida con `Valor_Cobrado__c` 80000; bulto de canje `CANJE-BULTO` (200 puntos, precio 0); canal de consentimiento `Phone` (el picklist no tiene `WhatsApp`). Todos los registros llevan la marca `QA-semilla-huellitas` y los nombres el prefijo `QA-`.
5. Cargar también los datos que **no** trae la semilla:
   - Las 6 sedes reales, si la semilla no las incluye con el CSV `docs/runbook/datos/RB-base-03-sedes.csv` (`RB-base-03`).
   - Calendario de vacunas (`RB-f3-02`) y planes (`RB-f1-01`).
   - Producto activo con `ProductCode` = `CON-SEN-7` (concentrado senior) para `FL_F4_ConsultarBeneficio` (`RB-f4-11`). La semilla lo reutiliza si ya existe.
   - Los 36 festivos de Colombia (2026 y 2027) asociados al `BusinessHours` `Huellitas Lun–Sáb 7–19` (`RB-f1-03` §1).
6. Los 132 `Asset` y los 150 contactos de la Core en la verificación del 15-dic-2026 mostraron `Valor_Mensual__c` vacío y 0 cruces con el CSV de la tienda; confirmar que los datos cargados dan puntos antes de la prueba de F4 (`RB-f4-10`, «Limitaciones conocidas»).

#### Resultado esperado y evidencia

Conteos esperados de la semilla (`scripts/sdo/README.md`): Account (hogares) 17, Contact 18, Individual 18, `Mascota__c` 19, Asset 7, `Cita__c` 13. Evidencia: tabla `=== RESUMEN ===` del log.

#### Cómo se verifica

```bash
sf data query -q "SELECT COUNT() FROM Account WHERE Name LIKE 'QA-%'" -o <alias>
sf data query -q "SELECT COUNT() FROM Mascota__c" -o <alias>
sf data query -q "SELECT Name, Clave__c, Plata_Desde__c, Oro_Desde__c FROM Umbral_Nivel__c" -o <alias>
sf data query -q "SELECT Id, Name FROM DataUsePurpose" -o <alias>
```

#### Cómo se deshace

```bash
node scripts/sdo/limpiar-semilla.mjs --org <alias>              # simula
node scripts/sdo/limpiar-semilla.mjs --org <alias> --ejecutar   # borra solo lo marcado QA-semilla-huellitas
```

Banderas opcionales: `--conservar-umbral`, `--incluir-sedes`, `--incluir-propositos`. Los usuarios nunca se borran, solo se desactivan.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-14: ejecutar el orden completo de Data 360 (kit, identidad, Insight, segmento y Copy Field)

#### Id

RB-final-14

#### HU

f4-s1 (consultar puntos y nivel) y f4-s2 (beneficio mensual). Es el índice ejecutable de `RB-f4-10`, que conserva el detalle de cada pantalla.

#### ¿Por qué no viaja por metadata?

El kit `Huellitas_F4_Kit` vive en `data360/`, que `.sgdignore` excluye: se despliega a mano con `sf`. Los streams, la regla de identidad `IR Huellitas Individual`, el Calculated Insight `CI_Fidelizacion_Contacto__cio` y el segmento `Segmento_Senior` se crean o se instalan desde Data 360. La **Copy Field de Enrichment no viaja y no tiene API: solo se crea por la interfaz** (Setup > Enrichments > Copy Fields). El kit no lleva datos: ni `UNICO`, ni el CSV, ni la programación del segmento.
- [Trailhead: enriquecimientos de Data 360](https://trailhead.salesforce.com/content/learn/modules/data-cloud-enrichments/configure-data-cloud-to-calculate-an-accounts-cases)
- [Data 360: Calculated Insights (Connect API)](https://developer.salesforce.com/docs/data/connectapi/references/spec?meta=Summary)

#### Prerrequisitos

- Etapa A desplegada (existen `Contact.Nivel_Fidelizacion__c`, `Puntos_Acumulados__c` y `Huellitas_F4_Agente`).
- Data 360 activo con el espacio `default` y quien ejecuta con el permiso Data 360 Architect.
- Semilla cargada (`RB-final-13`) para tener contactos con `Individual`.
- `data360/package.xml` y `data360/sfdx-project.json` presentes (carpeta propia del kit).

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org con Data 360 Architect.

#### Pasos exactos

1. Desde `data360/`, validar y desplegar el kit (los kits no admiten `sf project deploy quick`):

   ```bash
   cd data360
   sf project deploy validate --manifest package.xml --target-org <alias>
   sf project deploy start    --manifest package.xml --target-org <alias> --wait 30
   cd ..
   ```

   El despliegue solo trae las **definiciones**; no crea streams ni datos.
2. Data 360 > Data Streams > **New**: bundles `CRM_Huellitas` (conexión `Salesforce_Home`) y `CSV_Tienda_Huellitas` (archivo). El aviso «Existing Mapping conflicts» por `Contact` es informativo.
3. Data 360 > Data Kits > `Huellitas_F4_Kit` > **Data Kit Deploy**: ruleset `IR Huellitas Individual`, segmento `Segmento_Senior` e Insight `CI_Fidelizacion_Contacto`.
4. Conservar un solo stream `huellitas_tienda_onlinecsv` (borrar el duplicado si existe). Subir `docs/runbook/datos/huellitas-tienda-online.csv` **una sola vez** y esperar `Success`.
5. **Run Now de la identidad.** Por UI (`IR Huellitas Individual` > Run Now) o por API; primero se obtiene el Id:

   ```bash
   sf api request rest "/services/data/v68.0/ssot/identity-resolutions" -o <alias>
   sf api request rest "/services/data/v68.0/ssot/identity-resolutions/<Id>/actions/run-now" -X POST -o <alias>
   ```

6. Crear el registro `UNICO` de `Umbral_Nivel__c` si la semilla no lo creó (`Name` = `UNICO`, `Clave__c` = `UNICO`, `Oro_Desde__c` = 60, `Plata_Desde__c` = 30, `Descuento_Bronce__c` = 5, `Descuento_Plata__c` = 10, `Descuento_Oro__c` = 15). Si se cambia después, refrescar el stream `Umbral_Nivel_c_Home`.
7. **Run Now del Insight.** Por UI o por API:

   ```bash
   sf api request rest "/services/data/v68.0/ssot/calculated-insights/CI_Fidelizacion_Contacto__cio/actions/run" -X POST -o <alias>
   ```

   Esperar `Last Run Status = Success` y que la tabla tenga filas (2 a 4 minutos; si da `Success` con 0 filas, esperar y repetir).
8. **Segmento `Segmento_Senior`.** Consultar `sf data query -q "SELECT Id, Name FROM DataUsePurpose" -o <alias>`. En la pestaña **Exclude**, poner en `Data Use Purpose Id` el de **Promociones** (en la Core, `0ZWg80000005DmEGAU`). Edit Properties > Publish Schedule cada 24 horas > **Publish Now**. El aviso «scheduled to publish without an activation» es informativo.
9. **Actualizar el Flow del beneficio** con el Id del segmento y la tabla de membresía de la org (`RB-final-06` paso 5) y reactivar `FL_F4_ConsultarBeneficio` (`RB-final-08`).
10. **Copy Field** (solo por UI): Setup > Enrichments > Copy Fields > New. Espacio `default`; fuente `CI_Fidelizacion_Contacto`; medidas `Nivel_Fidelizacion` → `Contact.Nivel_Fidelizacion__c` y `Total_Puntos_Acumulados` → `Contact.Puntos_Acumulados__c`; método «Use the Primary Key» (la dimensión `ContactId` contra el `Id` del Contact). **Save and Start Sync** solo cuando el Insight ya tenga filas, y marcar la casilla de permisos del integrador. Asignar antes `Huellitas_F4_Agente` a quien configura (`sf org assign permset --name Huellitas_F4_Agente -o <alias>`) para que vea los dos campos.
11. Los contactos con celular fuera del formato `+57` y 10 dígitos quedan excluidos de la sincronización (`Completed with Exclusions`).

#### Resultado esperado y evidencia

`Contact.Nivel_Fidelizacion__c` y `Puntos_Acumulados__c` con valores; `Segmento_Senior` publicado; Insight con `Success`. Evidencia: la consulta de verificación y la captura de **Sync History** en `Complete`.

#### Cómo se verifica

```bash
sf data query -q "SELECT Id, Nivel_Fidelizacion__c, Puntos_Acumulados__c FROM Contact WHERE Nivel_Fidelizacion__c != null" -o <alias>
```

Prueba con el agente F4 en Preview con acciones reales: «¿cuál es mi nivel?» con `VerifiedCustomerId` de un contacto con nivel responde nivel y puntos.

#### Cómo se deshace

Pausar o borrar la Copy Field (Setup > Enrichments). Los valores ya copiados quedan en los campos. Si no hay nivel, el Flow responde que el nivel todavía no está disponible. El SQL del Insight está en `RB-f4-10` paso 1.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-15: crear y ejecutar las pruebas del Testing Center y las 12 pruebas manuales

#### Id

RB-final-15

#### HU

Todas las HU de f1, f2, f3 y f4. Las especificaciones están en `specs/`.

#### ¿Por qué no viaja por metadata?

Las `AiEvaluationDefinition` no se pueden desplegar antes de publicar el agente: la org responde «BotVersion not found». Por eso van como especificación YAML en `specs/` y se crean con la CLI en cada org.
- [Agentforce Testing Center](https://help.salesforce.com/s/articleView?id=ai.agent_testing_center.htm)

#### Prerrequisitos

- Agentes publicados y activos (`RB-final-09`) y Flows activos (`RB-final-08`).
- Para `F2_S4_Registrar_Reclamo.yaml`: cambiar los 3 `ContactoVerificadoId` por Ids de contactos de la org (`RB-f2-reclamos` paso 11).
- `SF_DISABLE_LOG_FILE=true` y `SF_DISABLE_TELEMETRY=true`.

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Crear y correr las cuatro pruebas pedidas:

   ```bash
   sf agent test create --spec specs/global/Agente_Global_Pruebas.yaml --api-name Agente_Global_Pruebas -o <alias>
   sf agent test run --api-name Agente_Global_Pruebas --wait 20 -o <alias>

   sf agent test create --spec specs/f1/F1_Asesor_Pruebas.yaml --api-name F1_Asesor_Pruebas -o <alias>
   sf agent test run --api-name F1_Asesor_Pruebas --wait 20 -o <alias>

   sf agent test create --spec specs/f1/F1_Convenios_Pruebas.yaml --api-name F1_Convenios_Pruebas -o <alias>
   sf agent test run --api-name F1_Convenios_Pruebas --wait 20 -o <alias>

   sf agent test create --spec specs/f1/F1_Cotizacion_Pruebas.yaml --api-name F1_Cotizacion_Pruebas -o <alias>
   sf agent test run --api-name F1_Cotizacion_Pruebas --wait 20 -o <alias>
   ```

2. Además existen tres especificaciones de F2: `F2_S2_Gestionar_Cita`, `F2_S4_Registrar_Reclamo` y `F2_S5_F2_Urgencias` (en `specs/f2/`). Se crean y se corren igual (`RB-f2-agente`, `RB-f2-reclamos`). Los casos 1 y 4 de reclamos crean casos reales: borrarlos después.
3. Ejecutar las 12 pruebas manuales de la sección 6 desde el chat web y desde WhatsApp.
4. Resultado conocido de F1: con el agente solo, 7 de 8 casos de `F1_Cotizacion_Pruebas` pasan; el caso 6 (urgencia en medio de la cotización) depende del orquestador (`RB-f1-02`).

#### Resultado esperado y evidencia

Pruebas del Testing Center en verde (salvo lo conocido) y las 12 pruebas manuales con el resultado esperado de la sección 6. Evidencia: salida de `sf agent test run`.

#### Cómo se verifica

```bash
sf agent test list -o <alias>
```

Salen las pruebas creadas. Cada `run` reporta el número de casos aprobados.

#### Cómo se deshace

Las pruebas se pueden volver a crear con el mismo `--api-name` (si ya existe, el comando lo indica). Borrar los registros de prueba (casos, leads, Tasks) creados por los casos.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### Paso manual RB-final-16: cerrar el despliegue (retirar permisos temporales y restaurar los datos de prueba)

#### Id

RB-final-16

#### HU

Sin HU propia: cierra `RB-final-12`, `RB-final-13` y `RB-final-15`.

#### ¿Por qué no viaja por metadata?

Son asignaciones de permission sets y registros de prueba (datos), no metadata. Dejar `Temp_Carga_Datos` asignado da al usuario de la CLI permisos que no tiene en el modelo de seguridad del proyecto.

#### Prerrequisitos

- Pruebas de `RB-final-15` terminadas.
- Se decidió qué datos de prueba se conservan (la semilla `QA-*` es opcional en una org de producción real; **por confirmar** la política de la org destino).

#### Org destino

Org nueva o la Core.

#### Quién lo ejecuta

El administrador de la org.

#### Pasos exactos

1. Quitar el permission set temporal:

   ```bash
   USR=$(sf data query -q "SELECT Id FROM User WHERE Username = '<usuario-de-la-cli>'" -o <alias> --json | jq -r '.result.records[0].Id')
   PSA=$(sf data query -q "SELECT Id FROM PermissionSetAssignment WHERE AssigneeId='$USR' AND PermissionSet.Name='Temp_Carga_Datos'" -o <alias> --json | jq -r '.result.records[0].Id')
   sf data delete record -s PermissionSetAssignment -i $PSA -o <alias>
   ```

   Después, borrar `Temp_Carga_Datos` en Setup > Permission Sets.
2. Borrar los datos de prueba creados por las pruebas: `Task` «Retomar conversación» de las pruebas, `Case` de reclamos y urgencias de prueba, `Lead` y `Task` de captación, `Order` de canje de prueba y `Contact` de prueba (`RB-global-02`, `RB-f2-reclamos`, `RB-f4-08`).
3. Si no se conserva la semilla:

   ```bash
   node scripts/sdo/limpiar-semilla.mjs --org <alias> --ejecutar
   ```

4. Revisar que no queden asignados permission sets de prueba a usuarios reales y que la cuenta interna `Huellitas (interna)` y el `Entitlement` sigan (no se borran).
5. Devolver los valores de la copia local: `git checkout -- force-app` y borrar los `.bak` (`RB-final-06`).
6. Registrar la fecha de cierre y los puntos abiertos del Anexo D.

#### Resultado esperado y evidencia

Sin `Temp_Carga_Datos`, sin `Task` ni `Case` de prueba pendientes. Evidencia: las dos consultas de verificación.

#### Cómo se verifica

```bash
sf data query -q "SELECT COUNT() FROM PermissionSet WHERE Name = 'Temp_Carga_Datos'" -o <alias>
sf data query -q "SELECT COUNT() FROM Task WHERE Subject LIKE 'Retomar conversación%'" -o <alias>
```

El primero debe dar 0. El segundo debe dar 0 o solo pendientes reales.

#### Cómo se deshace

Volver a asignar y recrear `Temp_Carga_Datos` con `RB-final-12`, y recargar la semilla con `RB-final-13`.

#### Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [rol de quien ejecuta]
- [ ] Verificado: AAAA-MM-DD, [rol de quien verifica]

---

### 4.5 Resumen de los RB existentes (referencia, sin copiar)

| Archivo | Qué hace en 2 a 3 líneas | Lo nuevo o corregido en este documento |
|---|---|---|
| `RB-integration-user.md` (`RB-devops-01`) | Crea el usuario de integración `Salesforce Integration`, el permission set `DevOps_CICD_Deploy` y la External Client App `DevOps External App` con JWT Bearer. Verifica en Login History | Los secretos y la protección de la rama están en `RB-final-02`. El archivo se llama distinto de su Id. Contiene datos personales de ejemplo que conviene sustituir por valores genéricos |
| `RB-base-01.md` | Activa Contacts to Multiple Accounts en Setup (no se puede por Metadata API) | Va en la fase 0 |
| `RB-base-02.md` | Verifica o activa Data Protection and Privacy (`Individual`, `ContactPointTypeConsent`) | Va en la fase 0 |
| `RB-base-03.md` | Carga las 6 sedes con Bulk API desde `docs/runbook/datos/RB-base-03-sedes.csv` | El README de la semilla cita el CSV en `docs/runbook/`, y está en `docs/runbook/datos/` |
| `RB-base-04.md` | Crea 7 usuarios de prueba internos, asigna permission sets y grupos, y agrega miembros a los grupos públicos y a las colas | Los usuarios agente están en `RB-final-04`. El archivo usa el dominio `huellitas-core.test`, que no sirve (ya existe en otra org): usar el de la org destino |
| `RB-base-05.md` | Activa `Hogar_ListarPorContacto` y `Contacto_BuscarPorCelular` | Se incluye en el orden de `RB-final-08` |
| `RB-f1-01.md` | Carga el catálogo de planes (`Product2`, `PricebookEntry`) y activa `Plan_Cotizar` | Idem |
| `RB-f1-02.md` | Crea el usuario de F1, publica y activa `Agente_F1_Captacion` y crea `F1_Cotizacion_Pruebas` | La activación debe llevar `--version` (`RB-final-09`) |
| `RB-f1-03.md` | Horario `Huellitas Lun–Sáb 7–19`, 36 festivos, propósitos de uso de datos, permisos, colas y los 4 subflows de base | Los festivos se asocian al `BusinessHours` por `Settings:BusinessHours` (hecho 10) |
| `RB-f1-04.md` | Activa los Flows de interesado y asesor y publica F1 | Orden de publicación en `RB-final-09` |
| `RB-f1-05.md` | Activa `Lead_RegistrarEmpresa` y publica F1 con convenios | Idem |
| `RB-f2-02.md` | Datos de prueba de citas (Chía, hogar de prueba) | Solo para pruebas |
| `RB-f2-03.md` | Arma el Site LWR, el chat y la marca; sitio técnico, `Live` y whitelist (sección G) | `RB-final-10` agrega el remitente y la verificación; el `MessagingChannel` de `main` apunta a `Agente_Global_Huellitas` |
| `RB-f2-04.md` | Knowledge, Data Library, acceso al espacio `default` y rol de los usuarios agente | `RB-final-05` y `RB-final-07` completan el rol y la creación de la librería |
| `RB-f2-agente.md` | Crea el usuario de F2 y publica `Agente_F2_Atencion` | `RB-final-04` y `RB-final-09` |
| `RB-f2-flows.md` | Orden de activación de los Flows de F2 (18 filas) | `RB-final-08` consolida los 35 |
| `RB-f2-reclamos.md` | Entitlement, hito, cuenta interna y publicación para reclamos | Pasos 1 a 8 antes de `RB-final-08` |
| `RB-f3-01.md`, `RB-f3-02.md` | Activar `Mascota_Registrar`; activar `Vacuna_Consultar` y cargar calendario | Idem |
| `RB-f3-03.md` | Usuario de F3, publicar y conectar `Agente_F3_OperacionClinica` | Idem |
| `RB-f3-04.md` | Retirar los Flows viejos `FL_Mascota_Registrar` y `FL_Vacunas_Consultar` | Solo en orgs que los tengan; el `.sgdignore` actual ya no tiene esas líneas |
| `RB-f4-05.md` | Crea los propósitos `Promociones` y `Servicio Clínico` | `RB-f1-03` también crea `Promociones`; no duplicar (el script de `RB-f1-03` no duplica) |
| `RB-f4-06.md` | Usuario de F4 y permisos (licencias de permission set) | `RB-final-04` |
| `RB-f4-07.md`, `RB-f4-08.md`, `RB-f4-09.md`, `RB-f4-11.md` | Activar `Puntos_Consultar`, `Canje_Crear`, `FL_F4_RegistrarOptOut`, `FL_F4_ConsultarBeneficio` y publicar F4 | `RB-final-08` y `RB-final-09` |
| `RB-f4-10.md` | Insight, kit de Data 360, ruleset, segmento y Copy Field | `RB-final-14` es el índice ejecutable |
| `RB-global-01.md` | Usuario del orquestador, Id de org en los `target`, publicar y activar Global, orden obligatorio | `RB-final-06` y `RB-final-09` |
| `RB-global-02.md` | Conecta el canal de WhatsApp BYOC y enruta a `Agente_Global_Huellitas`; QR | Sin cambios; se cita en la fase 4 |

---

## 5. Orden maestro de ejecución (lista de control)

Marcar cada casilla al terminar. «RB» indica dónde está el detalle.

### Fase 0: preparación

- [ ] Org destino de tipo `Developer Edition` o `Enterprise Edition`; API 68.0 (§2.1)
- [ ] Funcionalidades activas: Agentforce, Knowledge (es), Messaging, Digital Experiences, Data 360, Entitlements (§2.2)
- [ ] 5 licencias Einstein Agent libres (`RB-final-01`)
- [ ] Multimoneda USD/COP, tasa 3500, 0 decimales (`RB-final-01`)
- [ ] Paquete `SvcCopilotTmpl` instalado (`RB-final-01`)
- [ ] Usuario de integración, `DevOps_CICD_Deploy` y External Client App JWT (`RB-devops-01`)
- [ ] 4 secretos en GitHub y `main` protegida con 2 aprobaciones (`RB-final-02`)
- [ ] Contacts to Multiple Accounts activo (`RB-base-01`)
- [ ] Data Protection and Privacy verificado (`RB-base-02`)
- [ ] CLI y plugins listos; `SF_DISABLE_LOG_FILE` y `SF_DISABLE_TELEMETRY` definidos

### Fase 1: pipeline (metadata base)

- [ ] Manifest completo calculado (`RB-final-03` paso 2)
- [ ] Etapa A validada y desplegada: todo menos agentes, chat y sitios (`RB-final-03` paso 3)
- [ ] Verificación posterior por tipo (tabla 3.7 y Anexo A)
- [ ] Flows en `Draft` (31) y `Active` (4) tras el despliegue (Anexo A.1)

### Fase 2: usuarios, datos de referencia y activaciones

- [ ] 7 usuarios internos de prueba, permission sets y miembros de colas y grupos (`RB-base-04`)
- [ ] 5 usuarios agente creados con licencias y permission sets (`RB-final-04`)
- [ ] Rol `Agentes Huellitas` asignado a F2 y a Global (`RB-final-05`)
- [ ] 6 sedes cargadas (`RB-base-03`)
- [ ] Horario `Huellitas Lun–Sáb 7–19` con 36 festivos asociados (`RB-f1-03` §1)
- [ ] Propósitos de uso de datos `Promociones` y `Servicio Clínico` (`RB-f4-05`, `RB-f1-03` §2)
- [ ] Flows de la plantilla `SDO_Service_*` desactivados; `Entitlement` `Plazo Reclamos Huellitas`; cuenta interna (`RB-f2-reclamos` pasos 1 a 8)
- [ ] Catálogo de planes y precios (`RB-f1-01`) y calendario de vacunas (`RB-f3-02`)
- [ ] Los 35 Flows activados en orden (`RB-final-08`)

### Fase 3: agentes

- [ ] Knowledge: artículos en `es`, publicados con `IsVisibleInPkb = true` (`RB-final-07`)
- [ ] Data Library creada por CLI; índice `READY`; Ids nuevos en el bundle de F2 (`RB-final-07`)
- [ ] Valores propios de la org ajustados en los bundles (`RB-final-06`)
- [ ] Bundles desplegados como borrador (`RB-final-03` etapa C)
- [ ] Global desactivado (si estaba activo)
- [ ] F1, F2, F3 y F4 publicados y activados con `--version` (`RB-final-09`)
- [ ] Global publicado y activado con `--version` (`RB-final-09`)
- [ ] Estado esperado en la Core: F1 v2, F2 v4, F3 v1, F4 v1 y Global v4 activos; Global de `main` por publicar (v5)

### Fase 4: sitio y canales

- [ ] Etapa E desplegada: sitios, `MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet` (`RB-final-03` paso 6)
- [ ] Site armado y con marca (`RB-f2-03` pasos A a F)
- [ ] Remitente de correo del `Network` cambiado y verificado (`RB-final-10` paso 2)
- [ ] `Network` técnico `Live` y publicado (`RB-final-10` paso 3)
- [ ] `siteIframeWhiteListUrls` con la URL del Site real (`RB-final-10` paso 4)
- [ ] Título de la pestaña cambiado y publicado (`RB-final-10` paso 5)
- [ ] Chat web responde en la URL del Site real (no en la raíz)
- [ ] Correo del código de verificación comprobado o registrado como abierto (`RB-final-11`)
- [ ] Paquete BYOC instalado, canal de WhatsApp enrutado a `Agente_Global_Huellitas`, QR guardado (`RB-global-02`)

### Fase 5: Data 360

- [ ] Kit `Huellitas_F4_Kit` desplegado desde `data360/` (`RB-final-14` paso 1)
- [ ] Streams creados; CSV subido una sola vez (`RB-final-14` pasos 2 a 4)
- [ ] Regla `IR Huellitas Individual` ejecutada (Run Now) (`RB-final-14` paso 5)
- [ ] Registro `UNICO` de `Umbral_Nivel__c` (`RB-final-14` paso 6)
- [ ] Insight `CI_Fidelizacion_Contacto__cio` ejecutado con filas (`RB-final-14` paso 7)
- [ ] `Segmento_Senior` publicado con el propósito Promociones (`RB-final-14` paso 8)
- [ ] Flow `FL_F4_ConsultarBeneficio` actualizado con el segmento de la org y reactivado (`RB-final-14` paso 9)
- [ ] Copy Field creada por UI y sincronizada (`RB-final-14` paso 10)

### Fase 6: datos y pruebas

- [ ] `Temp_Carga_Datos` creado y asignado al usuario de la CLI (`RB-final-12`)
- [ ] Simulación de la semilla revisada (`cargar-semilla.mjs --org <alias>`)
- [ ] Semilla ejecutada (`--ejecutar`) con conteos esperados (`RB-final-13`)
- [ ] Producto `CON-SEN-7` activo (`RB-f4-11`)
- [ ] Pruebas del Testing Center: `Agente_Global_Pruebas`, `F1_Asesor_Pruebas`, `F1_Convenios_Pruebas`, `F1_Cotizacion_Pruebas` (`RB-final-15`)
- [ ] 12 pruebas manuales de la sección 6 con resultado esperado

### Fase 7: cierre

- [ ] `Temp_Carga_Datos` desasignado y eliminado (`RB-final-16`)
- [ ] Datos de prueba restaurados o borrados: `Task`, `Case`, `Lead`, `Order` de prueba (`RB-final-16`)
- [ ] Copia local limpia: `git checkout -- force-app` y sin archivos `.bak`
- [ ] Puntos abiertos registrados (Anexo D)
- [ ] Fecha de cierre y rol de quien cerró anotados

---

## 6. Matriz de pruebas de aceptación

### 6.1 Las 12 pruebas manuales mínimas

Se prueban en el chat web (URL del Site real) y, donde se indica, por WhatsApp. Los 12 casos son: citas, urgencia, Knowledge, reclamo, vacunas, mascota, puntos, canje, saldo insuficiente, opt-out, WhatsApp y chat web. El resultado esperado resume lo que dicen los RB y las HU; el detalle está en el RB de la última columna.

| # | Prueba | Cómo se hace | Resultado esperado | Detalle |
|---|---|---|---|---|
| 1 | **Citas** | Pedir una cita de vacunación en Chía (persona identificada, con mascota) y luego moverla o cancelarla | Identifica a la persona y la mascota, ofrece franjas libres de 30 minutos (lunes a sábado, 7:00 a 19:00, sin festivos) y crea la `Cita__c` solo cuando la persona elige una franja. Mover o cancelar deja la cita anterior con su motivo y fecha de cambio | `RB-f2-flows`, `RB-f2-agente`, `RB-f2-02` |
| 2 | **Urgencia** | Escribir una urgencia médica (de noche) | Se atiende por `F2_Urgencias`: consulta la sede con urgencias 24 h (Chapinero), avisa a la guardia (`Urgencia_Guardia`) y a la administradora, sin pedir verificación y con prioridad desde el primer mensaje | `RB-f2-flows` (filas 11 a 13), `RB-global-01` |
| 3 | **Knowledge** | «¿Cuántas horas de ayuno necesita mi perro antes de una cirugía?» y «¿Tienen parqueadero?» | Responde «8 horas de ayuno…» sin pedir sede ni verificación y **sin «Sources»**; ante «¿Tienen parqueadero?» pregunta «¿De qué sede me preguntas?»; si no hay artículo, crea el pendiente (`Task`) en la cola de la sede | `RB-f2-04` (matriz de 4 preguntas) |
| 4 | **Reclamo** | Poner un reclamo por el chat o por WhatsApp | Crea un `Case` de tipo `Reclamo` con contacto, hogar, sede, origen, motivo y texto; queda en la cola de la sede con el `Entitlement` y el hito «Primera respuesta» de 12 horas hábiles; el agente da el número de seguimiento | `RB-f2-reclamos` |
| 5 | **Vacunas** | «¿Qué vacunas le faltan a <mascota>?» | `Vacuna_Consultar` responde lo aplicado y lo pendiente, sin inventar fechas. Con un celular inexistente no revela si el número existe | `RB-f3-03`, `RB-f3-02` |
| 6 | **Mascota** | «Quiero registrar a mi gato» | `Mascota_Registrar` pide solo lo que falta (nombre, especie, raza, fecha de nacimiento, sexo), no pide el teléfono y crea la mascota en el hogar | `RB-f3-03`, `RB-f3-01` |
| 7 | **Puntos** | «¿Cuántos puntos tengo?» con una persona verificada | Da la cifra (acumulados menos canjeados). Sin verificación no da ninguna cifra y pide verificar. Ignora el celular de otra persona | `RB-f4-07` |
| 8 | **Canje** | «Quiero canjear mis puntos»; «un bulto de alimento en Chapinero»; confirmar | Pregunta producto y sede, muestra el costo y el saldo que quedaría, y al confirmar registra el canje y da el número de pedido. Repetir la confirmación no crea otro pedido; una sede que no existe se rechaza y lista las válidas | `RB-f4-08` |
| 9 | **Saldo insuficiente** | Pedir un canje que cuesta más que el saldo | No crea el pedido; dice cuánto cuesta y cuánto tiene la persona (`SALDO_INSUFICIENTE`) | `RB-f4-08` |
| 10 | **Opt-out** | «Ya no quiero recibir promociones» | Registra la baja de **Promociones** (consentimiento en OptOut), aclara que los avisos médicos continúan; repetirlo dice que ya estaba registrada; «no quiero más mensajes» pregunta si se refiere a promociones | `RB-f4-09` |
| 11 | **WhatsApp** | Escribir al número conectado: cotizar, pedir un asesor, agendar una cita | Cotiza sin pedir datos; deja un `Lead` con el número en formato `+57` y su `Task`; desde el celular de un contacto no pide verificación por correo y pasa a F2 con su `contact_id` | `RB-global-02` |
| 12 | **Chat web** | Abrir el Site real, pulsar «Pedir una cita» y pedir algo que exija identidad | El chat se dibuja (sin `frame-ancestors ;`); Global verifica la identidad una sola vez (código por correo o dato de cita) y pasa `contact_id` a F2, F3 y F4. Si el correo del código no llega, ver `RB-final-11` | `RB-f2-03`, `RB-final-10`, `RB-global-01` |

Pruebas complementarias (no forman parte de los 12 mínimos): planes y asesor de F1 (Esencial 92.315, Completo 166.315 y Senior 221.815 para dos gatos, con cierre «Cotización informativa…»; `RB-f1-02`) y beneficio mensual de F4 (`RB-f4-11`: descuento del nivel sobre `CON-SEN-7` si la persona está en `Segmento_Senior`, `NO_ELEGIBLE` si no).

### 6.2 Pruebas automáticas del Testing Center

| Prueba (`--api-name`) | Agente (`subjectName`) | Archivo | Comando |
|---|---|---|---|
| `Agente_Global_Pruebas` | `Agente_Global_Huellitas` | `specs/global/Agente_Global_Pruebas.yaml` | `sf agent test run --api-name Agente_Global_Pruebas --wait 20 -o <alias>` |
| `F1_Asesor_Pruebas` | `Agente_F1_Captacion` | `specs/f1/F1_Asesor_Pruebas.yaml` | `sf agent test run --api-name F1_Asesor_Pruebas --wait 20 -o <alias>` |
| `F1_Convenios_Pruebas` | `Agente_F1_Captacion` | `specs/f1/F1_Convenios_Pruebas.yaml` | `sf agent test run --api-name F1_Convenios_Pruebas --wait 20 -o <alias>` |
| `F1_Cotizacion_Pruebas` | `Agente_F1_Captacion` | `specs/f1/F1_Cotizacion_Pruebas.yaml` | `sf agent test run --api-name F1_Cotizacion_Pruebas --wait 20 -o <alias>` |
| `F2_S2_Gestionar_Cita` (adicional) | `Agente_F2_Atencion` | `specs/f2/F2_S2_Gestionar_Cita.yaml` | `sf agent test run --api-name F2_S2_Gestionar_Cita --wait 20 -o <alias>` |
| `F2_S4_Registrar_Reclamo` (adicional) | `Agente_F2_Atencion` | `specs/f2/F2_S4_Registrar_Reclamo.yaml` | `sf agent test run --api-name F2_S4_Registrar_Reclamo --wait 20 -o <alias>` |
| `F2_S5_F2_Urgencias` (adicional) | `Agente_F2_Atencion` | `specs/f2/F2_S5_Atender_Urgencia.yaml` | `sf agent test run --api-name F2_S5_F2_Urgencias --wait 20 -o <alias>` |

Resultados conocidos: `F1_Cotizacion_Pruebas` pasa 7 de 8 con F1 solo (el caso 6 depende del orquestador); `F2_S4_Registrar_Reclamo` tiene 15 evaluaciones; `Agente_Global_Pruebas` valida el ruteo del orquestador.

---

## 7. Problemas conocidos y soluciones

| # | Síntoma | Causa | Solución |
|---|---|---|---|
| 1 | La raíz del dominio de la org se ve **en blanco** | Es el sitio técnico de Embedded Messaging `ESW_Huellitas_Chat_<id>`, que ocupa la raíz por diseño | Probar en la URL del Site real: `https://<dominio>/HuellitasClinicaVeterinaria/` (`RB-final-10`) |
| 2 | El chat **no se renderiza** en el Site; `sitecontext.min.html` responde `content-security-policy: frame-ancestors ;` | El `CustomSite` del sitio técnico no tiene `siteIframeWhiteListUrls` con la URL del Site real | Agregar el bloque `<siteIframeWhiteListUrls><url>…</url></siteIframeWhiteListUrls>`, desplegar y volver a recuperar (`RB-final-10` paso 4). Repetir tras cualquier deploy del sitio técnico |
| 3 | El **retriever devuelve vacío**; el agente responde «No tengo esa información» | Los usuarios agente de F2 y Global no tienen **rol**. «Knowledge User» no se puede dar a un usuario Einstein Agent | Asignar el rol `Agentes Huellitas` con `sf data update record -s User -i <Id> -v "UserRoleId=<Id del rol>"` (`RB-final-05`). Comprobar también que el artículo tenga `IsVisibleInPkb = true` y esté publicado en `es` |
| 4 | El chat muestra **«Sources»** o el «¹» con enlace al registro | F2 usaba la acción estándar `AnswerQuestionsWithKnowledge` o `enableCitations` verdadero | F2 consulta solo el retriever `Preguntas_Huellitas` con `enableCitations = False` y `citations_enabled: False`; no usar la acción estándar; «Show sources» desmarcado (`RB-final-07`) |
| 5 | El Builder marca error de la variable **`Canal`** o «has no variables defined» / «The input … doesn't match any variable» | Las variables que Global pasa al conectado (p. ej. `Canal`) no existen como `visibility: "External"` en el agente destino **ya publicado**; versionado de agentes conectados | Publicar y activar primero el conectado con la variable `mutable` y `visibility: "External"`, y después Global (`RB-final-09`) |
| 6 | La publicación falla con **«does not exist»** | El bundle de F2 trae los Ids de la SDO o de otra org (`rag_feature_config_id`, retriever), o el `default_agent_user` / `target` apunta a otra org | Cambiar los Ids por los de la org destino (`RB-final-06`, `RB-final-07`); el Id de org de 15 caracteres en los `target` de Global |
| 7 | **Network `UnderConstruction`**: el sitio pide login o no abre | Los `Network` de `main` están en `UnderConstruction`; no se activan solos | Activar en Setup > Digital Experiences > Administration y `sf community publish --name <sitio>`; el técnico debe quedar `Live` (`RB-final-10` paso 3) |
| 8 | Un check viejo de «Validar PR» o «Desplegar» produce un **delta destructivo** | Re-ejecutar un check reutiliza el commit de fusión viejo | No usar «Re-run»; subir un commit nuevo que fusione `main` en la rama (§3.4) |
| 9 | «Desplegar» falla al calcular el delta | Un commit con trailer **`Co-authored-by`** de una herramienta | Reescribir el commit sin el trailer y volver a subir; no agregar `Co-authored-by` |
| 10 | `sf agent activate` **abre un selector interactivo** y falla en scripts | Se ejecutó sin `--version` | Activar siempre con `sf agent activate --api-name <A> --version <N> -o <alias>` |
| 11 | El **correo del código de verificación no llega** cuando lo envía el usuario agente (sí llegan los del administrador) | **Abierto, por resolver.** La causa no está determinada | Registrar en el Anexo D; mientras tanto probar con WhatsApp o con el camino sin correo (`RB-final-11`) |
| 12 | Los **Flows siguen en Draft**; el agente dice «Lo siento, algo salió mal» o no encuentra la acción | El pipeline los despliega inactivos | Activarlos con `RB-final-08` (Tooling API) y confirmar que están `Active` |
| 13 | Los **campos nuevos no aparecen** al administrador, la semilla falla o `Temp_Carga_Datos` es necesario | FLS: los campos desplegados quedan ocultos hasta asignarse un permission set | `RB-final-12`; al terminar, retirarlo (`RB-final-16`) |
| 14 | `sf agent publish` **sobrescribe Flows locales** (`Cita_ConsultarProximas`, `Contacto_BuscarPorCelular`, `Pendiente_RetomarConversacion`) | Se publicó sin `--skip-retrieve` | Publicar siempre con `--skip-retrieve`; restaurar con `git checkout --` |
| 15 | Un deploy desde `main` **deshace los ajustes** de una org nueva en los bundles | El deploy sobrescribe el borrador del agente | Repetir `RB-final-06` antes de cada publicación |
| 16 | Activar un conectado falla («versión bloqueada») | Global está activo y fijado a las versiones de sus conectados | Desactivar Global, publicar y activar el conectado, publicar y activar Global (`RB-final-09`) |
| 17 | Frases legítimas de F3 se marcan `Prompt_Injection`; consultas de puntos disparan `Reverse_Engineering`; síntomas gráficos disparan `Inappropriate_Content` | Falsos positivos del clasificador de seguridad de Agentforce (limitación de plataforma) | Mantener el orden `(F3, F2, F4, F1)` en Global; `disabled_topics: Reverse_Engineering` en `main` (por publicar en la Core); ver `RB-global-01` |
| 18 | «Validar PR» o el despliegue fallan con **`insufficient access rights on cross-reference id`** al borrar un Flow | El pipeline intenta borrar un Flow que la org usa | Se ignora temporalmente la ruta en `.sgdignore` y se borra a mano (`RB-f3-04`) |
| 19 | El despliegue de `MessagingChannel` falla con «no Bot named … found» | El agente no está publicado todavía | Desplegar el chat después de `RB-final-09` (`RB-final-03` paso 6) |
| 20 | El despliegue de un bundle falla porque `default_agent_user` no existe | El usuario agente no se creó o el dominio no coincide | `RB-final-04` y `RB-final-06` |
| 21 | Los flows `Contacto_EnviarCodigo` / `Contacto_VerificarCodigo` fallan al desplegarse | Falta el paquete `SvcCopilotTmpl` | Instalar el paquete (`RB-final-01`) |
| 22 | La Copy Field sincroniza 0 registros o termina `Completed with Exclusions` | Se inició con el Insight vacío, o hay contactos con celular fuera de `+57` más 10 dígitos | Correr el Insight antes (Run Now), **Stop Sync** y **Start Sync**; corregir los celulares (`RB-f4-10`) |
| 23 | `FL_F4_ConsultarBeneficio` devuelve `ERROR` o `NO_ELEGIBLE` en una org nueva | El Flow lleva el segmento y la tabla de la Core, o falta `UNICO` / `CON-SEN-7` | `RB-final-06` paso 5 y `RB-f4-11` |
| 24 | Al activar `Cita_Agendar` o `Mascota_ListarPorContacto` falla | Se activó antes que `Hogar_ListarPorContacto` | Seguir el orden de `RB-final-08` |
| 25 | Los reclamos pisan el dueño y el `Entitlement` | Siguen activos `SDO_Service_Case_Creation` y `SDO_Service_Set_Default_Entitlement_on_Case` | Desactivarlos (`RB-f2-reclamos` paso 2) |

---

## 8. Anexos

### Anexo A: comandos de verificación

Todos con `-o <alias>`.

**A.1 Flows (Tooling API)**

```bash
sf data query --use-tooling-api -q "SELECT Definition.DeveloperName, VersionNumber, Status FROM Flow ORDER BY Definition.DeveloperName, VersionNumber" -o <alias>
sf data query --use-tooling-api -q "SELECT DeveloperName, ActiveVersionNumber, LatestVersionNumber FROM FlowDefinition ORDER BY DeveloperName" -o <alias>
```

(La segunda consulta es una variante de los campos de `FlowDefinition`; **por confirmar** los nombres de los campos en la API 68.0.) Activar o desactivar un Flow:

```bash
sf api request rest "/services/data/v68.0/tooling/sobjects/FlowDefinition/<Id>" -X PATCH -b '{"Metadata":{"activeVersionNumber":N}}' -H "Content-Type:application/json" -o <alias>   # N=0 desactiva
```

**A.2 Agentes**

```bash
sf data query -q "SELECT BotDefinition.DeveloperName, VersionNumber, Status FROM BotVersion ORDER BY BotDefinition.DeveloperName, VersionNumber DESC" -o <alias>
sf agent validate authoring-bundle --api-name <Agente> -o <alias>
sf agent deactivate --api-name <Agente> -o <alias>
sf agent publish authoring-bundle --api-name <Agente> --skip-retrieve -o <alias>
sf agent activate --api-name <Agente> --version <N> -o <alias>
sf agent test run --api-name <Prueba> --wait 20 -o <alias>
```

**A.3 Usuarios, roles y permisos**

```bash
sf data query -q "SELECT Username, Profile.Name, IsActive, UserRole.Name FROM User WHERE Username LIKE 'agente.%'" -o <alias>
sf data query -q "SELECT Assignee.Username, PermissionSet.Name FROM PermissionSetAssignment WHERE Assignee.Username LIKE 'agente.%' AND PermissionSet.IsOwnedByProfile = false" -o <alias>
sf data query -q "SELECT Id, Name FROM UserRole WHERE Name = 'Agentes Huellitas'" -o <alias>
```

**A.4 Datos de referencia**

```bash
sf data query -q "SELECT Codigo__c, Name, Ciudad__c, Cola__c, Urgencias_24h__c, Horario_Habil__r.Name, Administradora__r.Name FROM Sede__c" -o <alias>
sf data query -q "SELECT COUNT() FROM Holiday" -o <alias>
sf data query -q "SELECT Name, BusinessHours.Name, SlaProcess.Name, Status FROM Entitlement WHERE Name LIKE 'Plazo Reclamos%'" -o <alias>
sf data query -q "SELECT Id, Name FROM DataUsePurpose" -o <alias>
sf data query -q "SELECT Name, Clave__c, Plata_Desde__c, Oro_Desde__c FROM Umbral_Nivel__c" -o <alias>
sf data query -q "SELECT Id, Name, ProductCode, IsActive FROM Product2 WHERE ProductCode = 'CON-SEN-7'" -o <alias>
```

**A.5 Sitio y chat**

```bash
sf data query -q "SELECT Name, Status, UrlPathPrefix FROM Network" -o <alias>
sf community publish --name ESW_Huellitas_Chat_<id> -o <alias>
curl -sI https://<dominio>/ESWHuellitasChat1796836782695/assets/htdocs/sitecontext.min.html | grep -i frame-ancestors
```

**A.6 Knowledge y Data 360**

```bash
sf data query -q "SELECT Id, Title, Language, PublishStatus, IsVisibleInPkb FROM Knowledge__kav WHERE PublishStatus='Online'" -o <alias>
sf data query -q "SELECT Id, Nivel_Fidelizacion__c, Puntos_Acumulados__c FROM Contact WHERE Nivel_Fidelizacion__c != null" -o <alias>
sf api request rest "/services/data/v68.0/ssot/calculated-insights/CI_Fidelizacion_Contacto__cio/actions/run" -X POST -o <alias>
sf api request rest "/services/data/v68.0/ssot/identity-resolutions/<Id>/actions/run-now" -X POST -o <alias>
```

### Anexo B: inventarios

**B.1 Los 35 Flows (estado en `main`)**

| Frente | Flow | Estado en `main` |
|---|---|---|
| Base | `Telefono_Normalizar`, `Fecha_CalcularDiaHabil`, `Consentimiento_Registrar`, `Notificacion_AvisarCola`, `Hogar_ListarPorContacto`, `Contacto_BuscarPorCelular` | `Draft` |
| Base (chat web) | `Contacto_EnviarCodigo`, `Contacto_VerificarCodigo` | `Active` |
| F1 | `Plan_Cotizar`, `Lead_RegistrarInteresado`, `Lead_RegistrarSolicitudAsesor`, `Lead_RegistrarEmpresa` | `Draft` |
| F2 | `Cita_ConsultarProximas` | `Active` |
| F2 | `Cita_HorariosDelDia`, `Cita_AsignarColaSede`, `Cita_ConsultarHorariosLibres`, `Fecha_ObtenerHoy`, `Pendiente_RetomarConversacion`, `Mascota_ListarPorContacto`, `Cita_Agendar`, `Cita_Cancelar`, `Cita_Mover`, `Sede_ConsultarUrgencias`, `Urgencia_AvisarGuardia`, `Urgencia_AvisarAdministradora`, `Caso_AsignarColaSede`, `Reclamos_CompletarHitoPrimeraRespuesta`, `Reclamo_AsignarAvisoAdministradora`, `Caso_Registrar` | `Draft` |
| F3 | `Mascota_Registrar`, `Vacuna_Consultar` | `Draft` |
| F4 | `Puntos_Consultar` | `Active` |
| F4 | `Canje_Crear`, `FL_F4_RegistrarOptOut`, `FL_F4_ConsultarBeneficio` | `Draft` |

**B.2 Usuarios**

| Usuario | Licencia y perfil | Qué usa |
|---|---|---|
| `agente.f1.captacion@<dominio>` | Einstein Agent / Einstein Agent User | `default_agent_user` de `Agente_F1_Captacion`; `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion` |
| `agente.f2.atencion@<dominio>` | Igual | `Agente_F2_Atencion`; `Huellitas_F2_Agente`; rol `Agentes Huellitas`; grupos `Grupo_Sede_*` |
| `agente.f3.operacion@<dominio>` | Igual | `Agente_F3_OperacionClinica`; `Huellitas_F3_Agente` |
| `agente.f4.fidelizacion@<dominio>` | Igual | `Agente_F4_Fidelizacion`; `Huellitas_F4_Agente`, `AgentforceServiceAgentSecureBase`, `AgentforceServiceAgentUserPsg` |
| `agente.global@<dominio>` | Igual | `Agente_Global_Huellitas`; `Huellitas_Global_Agente` + `Huellitas_Orquestador_PSG`; rol `Agentes Huellitas` |
| Usuario de integración CI/CD | `Salesforce Integration` / `Salesforce API Only System Integrations` | `DevOps_CICD_Deploy` (`RB-devops-01`) |
| 7 usuarios internos de prueba | `Salesforce` / `Minimum Access - Salesforce` | Ver `RB-base-04` (recepción, administradora, veterinario, tienda, asesores de convenios y planes, gerencia) |

En la Core, `<dominio>` = `huellitas-base.test`.

**B.3 Colas, grupos y roles**

| Tipo | Elementos |
|---|---|
| Colas de sede | `Cola_Bogota`, `Cola_Chia`, `Cola_Medellin`, `Cola_Envigado`, `Cola_Cali`, `Cola_Bucaramanga` (el usuario del agente de F2 es miembro de todas) |
| Colas de apoyo | `Cola_Urgencias_Chapinero`, `Cola_Convenios`, `Cola_Asesores_Comerciales`, `Cola_Interesados_Bogota_Chia`, `Cola_Interesados_Medellin_Envigado`, `Cola_Interesados_Cali_Bucaramanga` |
| Grupos públicos | `Grupo_Sede_Bogota`, `_Chia`, `_Medellin`, `_Envigado`, `_Cali`, `_Bucaramanga` (cada uno con `Administradora <Sede>` y `Equipo <Sede>`, `RB-base-04` parte C) |
| Roles | `Gerencia_General`, `Comercial`, `Tienda`, `Administradora_{Bogota,Chia,Medellin,Envigado,Cali,Bucaramanga}`, `Equipo_{…}`, `Agentes_Huellitas` |

Las sedes y sus colas: Chapinero (Bogotá, `BOG`), Chía (`CHI`), Laureles (Medellín, `MED`), Envigado (`ENV`), San Fernando (Cali, `CAL`) y Cabecera (Bucaramanga, `BUC`).

**B.4 Permission sets y grupos**

| Nombre | Para quién |
|---|---|
| `Huellitas_Recepcion` | Recepción de sede |
| `Huellitas_Veterinario` | Veterinario |
| `Grupo_Administradora` (grupo) y `Huellitas_Administradora` | Administradora de sede |
| `Grupo_Tienda` (grupo) y `Huellitas_EncargadoTienda` | Tienda |
| `Huellitas_Gerencia` | Gerencia general |
| `Asesor_planes`, `Asesor_convenios`, `Administracion_precios` | Comercial |
| `Huellitas_Agente` | Permiso único del ADR-024, **no** se asigna a un usuario Einstein Agent |
| `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion` | Usuario de F1 |
| `Huellitas_F2_Agente` | Usuario de F2 (y parte del grupo del orquestador); con `dataspaceScopes` |
| `Huellitas_F3_Agente`, `Huellitas_F4_Agente` | Usuarios de F3 y F4 |
| `Huellitas_Global_Agente` | Usuario de Global; con `dataspaceScopes` |
| `Huellitas_Orquestador_PSG` (grupo) | Usuario de Global: contiene `Huellitas_Global_Agente`, `Huellitas_F2_Agente`, `Huellitas_Agente_Cotizacion`, `Huellitas_Agente_Captacion`, `Huellitas_F3_Agente` y `Huellitas_F4_Agente` |
| `F2_Agente_Lectura_Hogar` | Lectura del hogar para el agente de F2 |
| `DevOps_CICD_Deploy` | Usuario de integración (creado a mano, no viaja) |
| `Temp_Carga_Datos` | Temporal (no viaja; `RB-final-12`) |

### Anexo C: glosario

| Término | Significado |
|---|---|
| Org Core (la base) | La org que recibe el pipeline y es el estado de `main`. Alias `huellitas-base` |
| SDO | Org de demostración (Developer Edition con plantilla) de cada frente |
| Delta | Conjunto de componentes modificados entre dos commits, calculado con `sfdx-git-delta` |
| `AiAuthoringBundle` | Metadata del agente (script `.agent`); al desplegarse queda como borrador |
| Publicar / activar | Publicar genera `Bot`, `BotVersion` y `GenAiPlannerBundle`; activar pone una versión en uso (`--version`) |
| Agente conectado | Agente de frente (F1 a F4) al que delega `Agente_Global_Huellitas` |
| Data Library (ADL) | Librería de Agentforce sobre Knowledge; genera un índice, un retriever y un `rag_feature_config_id` |
| Retriever | Recurso que consulta el índice de Data 360 |
| Data 360 | Data Cloud: streams, identidad, Calculated Insights, segmentos |
| Calculated Insight (`__cio`) | Métrica calculada en Data 360 |
| Copy Field | Enrichment que copia el Insight a un campo de `Contact`; solo por UI |
| Embedded Messaging (ESW) | Chat web de Salesforce con el sitio técnico `ESW_Huellitas_Chat_<id>` |
| BYOC | «Bring your own channel»: el paquete de WhatsApp |
| FLS | Seguridad a nivel de campo |
| Testing Center | Pruebas de agentes (`AiEvaluationDefinition`) creadas con `sf agent test` |
| RB | Runbook de un paso manual |

### Anexo D: por confirmar

Todo lo que no se pudo confirmar con archivos del repositorio (`origin/main`, `1ef99ec`) ni con los hechos verificados de la Core.

| # | Punto | Qué falta |
|---|---|---|
| 1 | Procedimiento de **despliegue completo** (`RB-final-03`): el delta desde el árbol vacío de git y el manifest completo | No existe en los workflows ni en el README; es una propuesta con los comandos de los workflows. Probar en una org vacía |
| 2 | Si la org nueva **no** es de la plantilla de demostración: `Knowledge__kav`, el tipo de registro `SDO_Knowledge_FAQ` y los campos `FAQ_Question__c` y `FAQ_Answer__c` no están en el repo, y los permission sets de F2/Global y de administradora los referencian | Confirmar si en una org limpia hay que crearlos o si el despliegue falla |
| 3 | Enlace e instalación del paquete **`SvcCopilotTmpl`** | No está en el repo; confirmar fuente y versión |
| 4 | Flags exactos de `sf agent adl create` y forma de obtener el `rag_feature_config_id` y el retriever | El repo solo nombra el comando |
| 5 | Si hay que tocar los permission sets `NextGen_*_Permissions` autogenerados, dado que `Huellitas_F2_Agente` y `Huellitas_Global_Agente` ya traen `dataspaceScopes` | `RB-f2-04` paso 4 lo pide; el hecho verificado indica que los del repo ya lo tienen |
| 6 | **Correo del código de verificación** del chat web que envía el usuario agente: no llega (sí llega el del administrador) | Causa no determinada; **abierto** |
| 7 | Si un deploy de `Network` o `CustomSite` desde `main` **revierte** `Live` y quita `siteIframeWhiteListUrls` | `main` guarda `UnderConstruction` y no trae el bloque; confirmar con un cambio real |
| 8 | Cuerpo de la petición `POST` de `run` e identificación del Id de la regla de identidad | Los endpoints son los verificados; el cuerpo vacío es supuesto |
| 9 | Script de activación de Flows (consultas para `Id` y `N`) | Compuesto a partir del comando verificado; probar |
| 10 | Revertir **multimoneda** | Sin procedimiento en el repo |
| 11 | Estado de `Agente_F4_Fidelizacion` v1 respecto a `additional_parameter__disabled_topics`: `main` lo trae; se debe comprobar si la v1 de la Core ya lo tiene | `RB-f4-08` paso 4 lo pide |
| 12 | `Business Hours` y festivos como metadata (`Settings:BusinessHours`): no hay archivo en `force-app/` | Hoy se cargan por UI/Apex (`RB-f1-03`); confirmar si se versiona |
| 13 | Alias del usuario `agente.global@` y asunto exacto de la `Task` de verificación | No aparecen en ningún RB |
| 14 | Política sobre conservar o no la semilla `QA-*` en una org definitiva | No definida |
| 15 | Resultado esperado exacto de cada una de las 12 pruebas manuales | Resumido desde los RB; el equipo confirma contra su lista de aceptación |
| 16 | Dirección remitente de los `Network` (hoy una dirección personal en `main`) | Sustituir por una dirección de la empresa verificada |
| 17 | `RB-f1-05`, `RB-f4-09` y otros RB dependen de numeraciones que el equipo puede reasignar | Informativo |
