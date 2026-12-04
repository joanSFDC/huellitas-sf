# Paso manual RB-devops-01: configurar usuario de integración CI/CD, permisos y External Client App

## Id
RB-devops-01

## HU
Configuración base de CI/CD (validación y despliegue automático de PRs mediante GitHub Actions y OAuth JWT Bearer).

## ¿Por qué no viaja por metadata?
La creación de usuarios, la asignación de licencias (*Permission Set Licenses*), la asignación de *Permission Sets* a usuarios y la configuración inicial de certificados/políticas de autenticación JWT en la *External Client App* son operaciones de administración de identidad y licenciamiento de la org que no se gestionan ni versionan por Metadata API antes de tener el pipeline operativo.

## Prerrequisitos
- Quien ejecuta tiene el perfil **System Administrator** en la org destino.
- Contar con al menos una licencia disponible de **Salesforce Integration** (User License) y **Salesforce API Integration** (Permission Set License).
- Tener generado el certificado público (`.crt`) correspondiente a la llave privada configurada en los secretos de GitHub Actions para el flujo OAuth JWT Bearer.
- Va antes de ejecutar cualquier check de validación (`Validar PR`) o despliegue automático desde GitHub Actions.

## Org destino
Org Core (y cualquier sandbox/org destino conectada al pipeline de CI/CD).

## Quién lo ejecuta
Joan (o administrador de la org), registrando la evidencia de configuración.

## Pasos exactos

### 1. Crear el usuario de integración
1. Ir a **Setup > Users > Users > New User**.
2. Configurar los datos del usuario:
   - **Name:** `Integration DevOps`
   - **Alias:** `idevops`
   - **Username:** `jorduz@idevops.com` (o el equivalente de la org destino)
   - **Email:** `jorduz@salesforce.com`
   - **Role:** `CEO`
   - **User License:** `Salesforce Integration`
   - **Profile:** `Salesforce API Only System Integrations`
   - **Active:** marcado (`true`)
3. Guardar (**Save**).

### 2. Asignar la Permission Set License
1. En el registro del usuario **Integration DevOps**, bajar a la sección **Permission Set License Assignments**.
2. Hacer clic en **Edit Assignments**.
3. Marcar **Salesforce API Integration**.
4. Guardar (**Save**).

### 3. Crear y asignar el Permission Set (`DevOps_CICD_Deploy`)
1. Ir a **Setup > Users > Permission Sets > New**.
2. Configurar:
   - **Label / API Name:** `DevOps_CICD_Deploy`
   - **License:** `Salesforce API Integration` (o `--None--`)
3. Guardar (**Save**).
4. Entrar a **System Permissions > Edit** y activar los siguientes permisos:
   - **Modify All Data**
   - **Customize Application** (habilita creación de objetos, campos y edición de picklists estándar como `CaseStatus` y `CaseReason`)
   - **Modify Metadata Through Metadata API Functions** (activa también *View Setup and Configuration*, necesario para consultar `Organization` y desplegar metadatos)
   - **Manage Sharing** (necesario para modificar *Organization-Wide Defaults*, por ejemplo `Case` en privado)
   - **Author Apex** (necesario para ejecutar pruebas con `--test-level RunLocalTests`)
5. Guardar (**Save**) y confirmar el resumen de permisos.
6. Hacer clic en **Manage Assignments > Add Assignment**, seleccionar **Integration DevOps** y guardar.

### 4. Configurar la External Client App (`DevOps External App`)
1. Ir a **Setup > Apps > External Client Apps > External Client App Manager**.
2. Crear o abrir la app **DevOps External App** (`Type: Local`, `App Status: Enabled`, `Contact Email: jorduz@salesforce.com`).
3. En la pestaña **Settings** (OAuth Settings):
   - Habilitar OAuth y el flujo **JWT Bearer** subiendo el certificado digital (`.crt`).
   - Asegurar los scopes necesarios (`Manage user data via APIs (api)` y `Perform requests at any time (refresh_token, offline_access)`).
4. En la pestaña **Policies > Edit**:
   - **App Authorization (Permitted Users):** `Admin approved users are pre-authorized`.
   - **Select Profiles:** mover `Salesforce API Only System Integrations` a **Selected Profiles**.
5. Guardar (**Save**).

## Resultado esperado y evidencia
- El usuario **Integration DevOps** aparece activo con perfil `Salesforce API Only System Integrations`, *Permission Set License* `Salesforce API Integration` y *Permission Set* `DevOps_CICD_Deploy`.
- **DevOps External App** aparece en estado `Enabled`, con política `Admin approved users are pre-authorized` y el perfil `Salesforce API Only System Integrations` en *Selected Profiles*.
- Capturas de pantalla del detalle del usuario y de las políticas de la app en `docs/runbook/img/`.

## Cómo se verifica
1. Relanzar un job de **Validar PR** en GitHub Actions (o ejecutar autenticación JWT local con Salesforce CLI contra la org).
2. En **Setup > Users > Integration DevOps > Login History**, confirmar un registro con:
   - **Login Type:** `Remote Access 2.0`
   - **Login Subtype:** `OAuth JWT Bearer`
   - **Status:** `Success`
   - **Application:** `DevOps External App`
3. Confirmar que el paso de validación (`sf project deploy validate`) supera la consulta de `Organization` y no arroja errores de permisos (`Manage Sharing`, `Customize Application` o `Modify Metadata`).

## Cómo se deshace
1. En **Setup > Users > Integration DevOps**, desactivar el usuario (**Active** desmarcado) o remover la asignación de `DevOps_CICD_Deploy` y `Salesforce API Integration`.
2. En **External Client App Manager > DevOps External App**, hacer clic en **Disable** o remover `Salesforce API Only System Integrations` de *Selected Profiles*.

## Estado y fecha
- [ ] Pendiente
- [x] Ejecutado: 2026-11-30, Joan
- [ ] Verificado: AAAA-MM-DD, [nombre]