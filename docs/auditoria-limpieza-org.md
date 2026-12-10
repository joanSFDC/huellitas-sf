# Auditoría de limpieza de org (solo lectura)

- **Org:** alias `sdo-f4` · Id `00Dbm00001ArNrSEAV` · usuario `trailsignup.f479e496407b61@salesforce.com` · API 68.0
- **Fecha:** 2026-12-04
- **Alcance:** informe y plan. No se ejecutó ningún `delete`, `update`, deploy, Apex anónimo, `git commit` ni `git push`.
- **Comandos usados:** `sf org display` y `sf data query` (SOQL agregado y de lectura).
- **Propósito:** preparar la org para cargar una semilla nueva, creada desde cero con los objetos de `force-app`.

## 1. Hallazgos clave

1. **Los objetos custom están vacíos.** `Mascota__c`, `Vacuna_Aplicada__c`, `Cita__c`, `Sede__c`, `Umbral_Nivel__c` y `Pregunta_Preconsulta__c` tienen 0 registros. No hay nada que borrar ahí.
2. **Todo el contenido demo es del SDO.** Las 52 cuentas, 150 contactos, 374 leads, 589 oportunidades, 68 casos, 132 assets, 97 órdenes, 109 tareas y 138 eventos tienen `CreatedBy = Joan Emmanuel Orduz`, el usuario que provisionó la SDO. Las cuentas, además, tienen todas el mismo `CreatedDate` (2026-11-21). El único registro operativo es una `MessagingSession` creada hoy.
3. **Los Record Types de `force-app` existen y están activos, pero sin datos.** `Account.Hogar/Empresa`, `Case.Reclamo/Urgencia` y `Lead.Convenio_Empresa/Plan_Familiar` tienen 0 registros. Los datos demo usan RTs propios de la SDO (`SDO_Account_Simple`, `SDO_Lead_Default`, `SDO_Service_Case`, etc.), que no están en `force-app`.
4. **La metadata organizacional de `force-app` no está desplegada en esta org.** Hay 0 colas `Cola_*`, 0 grupos `Grupo_Sede_*`, 0 roles `Administradora_*` / `Equipo_*`, 0 permission sets `Huellitas_*` y 0 permission set groups. Esto no afecta la limpieza, pero las sharing rules de `force-app` no pueden estar activas aquí hasta que se despliegue ese metadata.
5. **Hay compañeros trabajando en esta org.** Los usuarios `duvan+f4@huellitas.com`, `jrozo+data360@huellitas.com` y `juandiego+data360@huellitas.com` son administradores reales, con login reciente. Son intocables.
6. **`force-app` no tiene Apex, Triggers, Flows, Custom Settings ni Custom Metadata**, y no hay usernames ni emails hardcodeados. El único criterio de conservación proviene de las integraciones del sistema y de los usuarios humanos del equipo.

## 2. Conteos y clasificación por objeto

| Objeto | En force-app | Registros | Clasificación | Criterio / Riesgo |
|---|---|---|---|---|
| `User` | Referenciado (`Sede__c.Administradora__c`, `Cita__c.Veterinario__c`) | 77 | Desactivar y conservar (ver sección 3) | Los Users no se borran. |
| `Account` | Sí (RT `Hogar`, `Empresa`) | 52 (0 con RT de force-app) | Borrable | 4 cuentas son de usuarios Partner. 49 tienen Opportunities, 23 Cases, 18 Assets, 5 Orders y 3 Contracts. Borrar la cuenta borra en cascada sus Contacts, Opps, Cases y otros hijos. |
| `Contact` | Sí | 150 (53 sin cuenta) | Borrable, con revisión | 11 contactos están ligados a usuarios portal (Partner / Community Plus). Hay que desactivar esos usuarios antes de borrarlos. |
| `Lead` | Sí | 374 (0 convertidos; 18 en colas) | Borrable | Todos son demo. |
| `Opportunity` | No | 589 (361 Closed Won) | Borrable | Todas son demo, de `Joan Emmanuel Orduz`. 2 no tienen cuenta. |
| `Case` | Sí | 68 (0 con RT de force-app; 2 en colas SDO) | Borrable | Todos son demo. |
| `Product2` | Sí | 171 (161 activos, 10 inactivos) | Revisar `[POR DEFINIR]` | 30 productos están en `OrderItem`, por lo que no se pueden borrar mientras existan esas órdenes. Se desactivan con `IsActive=false` si se quieren conservar. |
| `PricebookEntry` / `Pricebook2` | No | 725 / 15 | Revisar `[POR DEFINIR]` | El Standard Pricebook no se puede borrar. Cuelgan de `Product2`. |
| `Asset` | Sí | 132 | Borrable | Todos son demo. Cuelgan de `Account` y `Contact`. |
| `Order` | Sí | 97 (52 `Activated`, 45 `Draft`) | Borrable, con revisión | Las órdenes `Activated` no se pueden borrar directamente. Hay que pasarlas a `Draft` (cambio de estado) antes de borrar, que es una operación de escritura. |
| `Contract` | No | 4 | Revisar `[POR DEFINIR]` | No consulté el `Status`. Si hay contratos `Activated`, hay que revertirlos antes de borrarlos. |
| `Task` / `Event` | No | 109 / 138 | Borrable | Todas son demo de `Joan Emmanuel Orduz`. |
| `Campaign` | No | 26 | `[POR DEFINIR]` | Demo del SDO, fuera de `force-app`. |
| `Entitlement` | No (`Entitlement.settings` sí) | 9 | Intocable | Soporta el proceso de servicio del SDO. |
| `BusinessHours` | No | 6 | Intocable | `Sede__c.Horario_Habil__c` apunta a `BusinessHours`. Uno es `Default`. |
| `MessagingSession` | Sí (1 campo) | 1 (`Waiting`, `InboundInitiated`, 2026-12-04) | Intocable | Es una sesión viva creada hoy por Automated Process. |
| `Mascota__c` | Sí | 0 | n/a (vacío) | Padre Master-Detail de `Vacuna_Aplicada__c`. Hogar obligatorio con `Restrict`. |
| `Vacuna_Aplicada__c` | Sí | 0 | n/a (vacío) | Hija de `Mascota__c`. |
| `Cita__c` | Sí | 0 | n/a (vacío) | `Restrict` hacia `Mascota__c` y `Sede__c`. |
| `Sede__c` | Sí | 0 | n/a (vacío) | Se cargará desde la semilla. |
| `Umbral_Nivel__c` | Sí | 0 | n/a (vacío) | Se cargará desde la semilla. |
| `Pregunta_Preconsulta__c` | Sí | 0 | n/a (vacío) | Se cargará desde la semilla. |
| Colas / Groups / Roles / Permission Sets de `force-app` | Sí | 0 en la org | n/a | Aún no desplegados (ver hallazgo 4). |
| Colas SDO (18) | No | 18 (2 casos y 18 leads en colas) | Intocable | `SDO_Service_*`, `SDO_Sales_*`, `MessagingSession`, `Chat`, etc. Dan soporte a Messaging y Contact Center. |

## 3. Usuarios (77)

| Categoría | Cantidad aprox. | Clasificación | Detalle |
|---|---|---|---|
| Equipo Huellitas (`@huellitas.com`) | 3 | Intocable | `duvan+f4`, `jrozo+data360`, `juandiego+data360`. Son System Administrator con login reciente. |
| Usuario actual (CLI) | 1 | Intocable | `trailsignup.f479e496407b61@salesforce.com`. |
| Sistema e integración | ~12 | Intocable | `Platform Integration User` (cloud@), `Integration User`, `Security User`, `Insights Integration`, `B2BMA Integration`, `SalesforceIQ Integration`, `Momentum Consent User`, `Automated Process` (×4), `Chatter Expert`. Los usan integraciones propias de Salesforce y Agentforce. |
| Guest de sitios | 6 | Intocable | `SDO - Consumer`, `SDO - Professional`, `SDO - B2B Commerce Enhanced`, `ESW_SDO_Messaging__*`, `sfpwebhook`, `PartnerHub360`. Son usuarios guest de sitios y Messaging. |
| SDO-Sales (6) y SDO-Service (5) | 11 | Desactivable | Personas demo (`Bill South`, `Ely East`, `Steven Service`, etc.). |
| Standard User `.demo` (agentes de servicio) | 23 | Desactivable | `harrylong@...demo`, etc. Hay que confirmar la lista completa. |
| System Administrator demo (`@example.com`) | 8 | Desactivable `[POR DEFINIR]` | `Elliott Executive`, `Mark Watson`, `Alf Operations`, `Quentin Engineer`, `Einstein Helper`, `Vance Channel`, `Sue Marketing`, `Alan Reed`. Son admins de la SDO. |
| `Einstein User` | 1 | Intocable `[POR DEFINIR]` | Lo usa Einstein, así que hay que confirmarlo antes de tocarlo. |
| Partner (4) y Customer Community Plus (7) | 11 | Desactivable | Están ligados a 4 cuentas y 11 contactos. Hay que desactivarlos antes de intentar borrar sus contactos y cuentas. |
| `Rider Bot` (admin inactivo) | 1 | Ya inactivo | Sin acción. |

Nota: los números son aproximados porque agrupé por perfil y tipo. El detalle por usuario sale de la query de la sección 5.

## 4. Orden seguro de borrado (hijos antes que padres)

Este orden es solo un plan. No se ejecutó nada.

1. `Task` y `Event`.
2. Objetos custom de Huellitas, si la semilla los vuelve a cargar: `Vacuna_Aplicada__c`, luego `Cita__c`, luego `Mascota__c`, luego `Sede__c`, `Umbral_Nivel__c` y `Pregunta_Preconsulta__c`. Hoy no tienen datos.
3. `Case` (primero los hijos si hay jerarquía; no verifiqué `ParentId`).
4. `Opportunity` (los `OpportunityLineItem` caen en cascada).
5. `Order` (pasar las `Activated` a `Draft`; los `OrderItem` caen en cascada).
6. `Contract` (revertir los `Activated` si los hay `[POR DEFINIR]`).
7. `Asset`.
8. `Lead`.
9. **Desactivar** los usuarios Partner y Community Plus. Después `Contact` y `Account`. Los contactos de usuarios portal no se pueden borrar mientras el usuario esté ligado.
10. `Product2`, `PricebookEntry` y `Pricebook2` (no estándar). Solo después de borrar `OrderItem` y `OpportunityLineItem`.
11. `Campaign`, solo si se decide `[POR DEFINIR]`.
12. **Desactivar** (nunca borrar) los usuarios demo marcados como desactivables.

## 5. Queries de auditoría ejecutadas

Todas con `sf data query -o sdo-f4`. Los conteos sin agrupar son `SELECT COUNT(Id) FROM <Objeto>` para: `User`, `Account`, `Contact`, `Lead`, `Opportunity`, `Case`, `Product2`, `Asset`, `Order`, `MessagingSession`, `Mascota__c`, `Vacuna_Aplicada__c`, `Cita__c`, `Sede__c`, `Umbral_Nivel__c`, `Pregunta_Preconsulta__c`, `Task`, `Event`, `Pricebook2`, `PricebookEntry`, `Contract`, `Campaign`, `Entitlement`, `BusinessHours`.

```sql
-- Usuarios
SELECT Profile.Name, IsActive, UserType, COUNT(Id) FROM User GROUP BY Profile.Name, IsActive, UserType
SELECT CreatedBy.Name, COUNT(Id) FROM User GROUP BY CreatedBy.Name
SELECT Id, Username, Name, Profile.Name, UserRole.Name, IsActive, CreatedBy.Name FROM User WHERE IsActive=true AND UserType='Standard' ORDER BY CreatedDate LIMIT 40
SELECT Username, Name, IsActive, LastLoginDate FROM User WHERE LastLoginDate!=null ORDER BY LastLoginDate DESC LIMIT 8
SELECT Name, IsActive, UserType FROM User WHERE Profile.Name='System Administrator' ORDER BY IsActive DESC
SELECT COUNT(Id) FROM User WHERE ContactId!=null AND IsActive=true
SELECT COUNT(Id) FROM Contact WHERE Id IN (SELECT ContactId FROM User WHERE ContactId!=null)
SELECT COUNT(Id) FROM Account WHERE Id IN (SELECT AccountId FROM User WHERE AccountId!=null)

-- Account / Contact
SELECT RecordType.DeveloperName, COUNT(Id) FROM Account GROUP BY RecordType.DeveloperName
SELECT Owner.Name, COUNT(Id) FROM Account GROUP BY Owner.Name
SELECT CreatedBy.Name, MIN(CreatedDate), MAX(CreatedDate), COUNT(Id) FROM Account GROUP BY CreatedBy.Name
SELECT COUNT(Id) FROM Account WHERE ParentId!=null
SELECT COUNT(Id) FROM Account WHERE Id IN (SELECT AccountId FROM Opportunity)   -- idem Case, Order, Contract, Asset
SELECT RecordType.DeveloperName, COUNT(Id) FROM Contact GROUP BY RecordType.DeveloperName
SELECT CreatedBy.Name, COUNT(Id) FROM Contact GROUP BY CreatedBy.Name
SELECT COUNT(Id) FROM Contact WHERE AccountId=null

-- Lead / Opportunity / Case
SELECT Status, COUNT(Id) FROM Lead GROUP BY Status
SELECT RecordType.DeveloperName, COUNT(Id) FROM Lead GROUP BY RecordType.DeveloperName
SELECT Owner.Type, COUNT(Id) FROM Lead GROUP BY Owner.Type
SELECT CreatedBy.Name, COUNT(Id) FROM Lead GROUP BY CreatedBy.Name
SELECT COUNT(Id) FROM Lead WHERE IsConverted=true
SELECT StageName, COUNT(Id) FROM Opportunity GROUP BY StageName
SELECT CreatedBy.Name, COUNT(Id) FROM Opportunity GROUP BY CreatedBy.Name
SELECT COUNT(Id) FROM Opportunity WHERE AccountId=null
SELECT RecordType.DeveloperName, COUNT(Id) FROM Case GROUP BY RecordType.DeveloperName
SELECT Status, COUNT(Id) FROM Case GROUP BY Status
SELECT Owner.Type, COUNT(Id) FROM Case GROUP BY Owner.Type
SELECT Owner.Name, COUNT(Id) FROM Case WHERE Owner.Type='Queue' GROUP BY Owner.Name
SELECT CreatedBy.Name, COUNT(Id) FROM Case GROUP BY CreatedBy.Name

-- Otros objetos estándar
SELECT Family, COUNT(Id) FROM Product2 GROUP BY Family
SELECT IsActive, COUNT(Id) FROM Product2 GROUP BY IsActive
SELECT CreatedBy.Name, COUNT(Id) FROM Product2 GROUP BY CreatedBy.Name
SELECT COUNT(Id) FROM Product2 WHERE Id IN (SELECT Product2Id FROM OrderItem)
SELECT Status, COUNT(Id) FROM Asset GROUP BY Status
SELECT Status, COUNT(Id) FROM Order GROUP BY Status
SELECT CreatedBy.Name, COUNT(Id) FROM Task GROUP BY CreatedBy.Name   -- idem Event, Asset, Order
SELECT Id, Status, CreatedDate FROM MessagingSession
SELECT IsActive, COUNT(Id) FROM Pricebook2 GROUP BY IsActive
SELECT Name, IsActive FROM BusinessHours

-- Presencia de metadata de force-app en la org
SELECT SobjectType, DeveloperName, IsActive FROM RecordType WHERE SobjectType IN ('Account','Lead','Case') AND DeveloperName IN ('Hogar','Empresa','Reclamo','Urgencia','Convenio_Empresa','Plan_Familiar')
SELECT COUNT(Id) FROM Group WHERE DeveloperName LIKE 'Cola_%' OR DeveloperName LIKE 'Grupo_Sede%'
SELECT COUNT(Id) FROM UserRole WHERE DeveloperName LIKE 'Administradora_%' OR DeveloperName LIKE 'Equipo_%'
SELECT COUNT(Id) FROM PermissionSet WHERE Name LIKE 'Huellitas%' OR Name IN ('Administracion_precios','Asesor_convenios','Asesor_planes')
SELECT Id, Name, DeveloperName FROM Group WHERE Type='Queue' ORDER BY Name
```

## 6. Pendientes por definir

- `[POR DEFINIR]` ¿Se desactivan los 8 System Administrators `@example.com` y `Einstein User`?
- `[POR DEFINIR]` ¿Se conservan `Product2` / `Pricebook` demo (hay 30 productos con órdenes) o se recarga todo el catálogo?
- `[POR DEFINIR]` ¿Qué hacer con `Campaign` (26) y los 4 `Contract` (no verifiqué su `Status`)?
- `[POR DEFINIR]` ¿Se despliega primero el metadata organizacional de `force-app` (colas, roles, grupos, permission sets) antes de cargar la semilla?
- Verificar antes de borrar: la jerarquía `Case.ParentId` (la query falló por restricción de SOQL) y los `Status` de `Contract`.
- No verifiqué otros objetos demo SDO fuera de esta lista (por ejemplo `ServiceAppointment`, `WorkOrder`, `Quote`, `Knowledge`, ni objetos de Commerce). Conviene revisarlos con la misma plantilla antes del borrado real.
