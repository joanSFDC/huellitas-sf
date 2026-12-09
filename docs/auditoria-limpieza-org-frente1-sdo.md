# Auditoría de limpieza: org frente1-sdo (solo lectura)

- Fecha: 2026-12-07
- Alias: `frente1-sdo`; usuario `trailsignup.41e3283c09039c@salesforce.com`; Org Id `00Dfj00000rSwwzEAC`
- Alcance: solo `sf org display` y `sf data query --json`. No se modificó nada en la org ni en el repo (salvo este documento).
- Método: `graphify` (instalado con `uv tool install graphifyy`) indexa solo los `.md`; las relaciones de `force-app` se leyeron de los `*.field-meta.xml`.

## 1. Hallazgos clave

1. **Los objetos custom del proyecto están vacíos.** `Sede__c`, `Cita__c`, `Mascota__c`, `Vacuna_Aplicada__c`, `Pregunta_Preconsulta__c` y `Umbral_Nivel__c` tienen 0 registros. No hay nada que borrar ahí. La semilla del proyecto aún no se ha cargado (el CMDT `Tipo_Cita__mdt` sí tiene `VACUNA`).
2. **Todo lo demás es data estándar del SDO.** Account (82), Contact (150), Lead (374), Opportunity (589), Case (68), Order (137), Asset (132), Product2 (170), PricebookEntry (718), Campaign (26, con 826 miembros), Task (108) y Event (138).
3. **`CreatedBy` no sirve para distinguir semilla de SDO.** Casi todo lo creó `Juan Enrique Rozo` (el admin que aprovisionó el SDO). Para separar demo de semilla propia hay que usar otro criterio `[POR DEFINIR]` (por ejemplo `CreatedDate` o un External Id).
4. **La metadata de `force-app` sí está desplegada:**
   - 11 colas `Cola_*` y 6 grupos `Grupo_Sede_*`.
   - Los 9 permission sets del proyecto y los PSG `Grupo_Administradora` y `Grupo_Tienda`.
   - Los RecordTypes `Hogar`, `Empresa`, `Reclamo`, `Urgencia`, `Convenio_Empresa` y `Plan_Familiar`.
   - Los roles `Administradora_*` (los demás roles `Equipo_*`, `Comercial`, `Tienda` y `Gerencia_General` no se verificaron individualmente).
5. **Mucha data SDO convive con la del proyecto.** Hay 29 colas y 30 grupos regulares, 15 Pricebooks y 12 usuarios portal/partner con Contact. Esa data no es del proyecto, pero sí del SDO.
6. **Bloqueos de borrado relevantes:**
   - 92 Order en `Activated` y 1 Contract `Activated`.
   - 30 Product2 están en `OrderItem`, 12 en `OpportunityLineItem`, 149 en `PricebookEntry` y 14 en `Asset`.
   - 12 Contact están ligados a usuarios portal/partner.
   - 5 Account son partner.
7. **Hay un MessagingSession** en cola `MessagingSession`, sin Case asociado.
8. **Los 8 Flows del proyecto están en `Draft`** y no hay Apex. En `force-app` no hay usernames ni Ids hardcodeados.

## 2. Tabla por objeto

| Objeto | Registros | En force-app | Clasificación | Dependencias / Riesgo |
|---|---|---|---|---|
| Sede__c | 0 | Sí | Revisar | Vacío. Padre `Restrict` de `Cita__c` y `Case.Sede__c`. Lo usan Flows, colas y sharing rules. |
| Cita__c | 0 | Sí | Borrable (vacío) | Nada que borrar hoy. |
| Mascota__c | 0 | Sí | Borrable (vacío) | Nada que borrar hoy. Padre `Restrict` de `Cita__c`. |
| Vacuna_Aplicada__c | 0 | Sí | Borrable (vacío) | Master-Detail con `Mascota__c`. |
| Pregunta_Preconsulta__c | 0 | Sí | Revisar | Vacío. `[POR DEFINIR]` si es catálogo a cargar. |
| Umbral_Nivel__c | 0 | Sí | Revisar | Vacío. `[POR DEFINIR]` si es configuración. |
| Tipo_Cita__mdt | 1 (`VACUNA`) | Sí | Intocable | Metadata. La usan los Flows `Cita_Agendar` y `Cita_ConsultarHorariosLibres`. |
| Account | 82 | Sí (RT `Empresa`, `Hogar`) | Revisar | 4 sin RT, 42 `SDO_Account_Simple`, 30 `SDO_PersonAccounts`, 5 `SDO_Account_Partner`, 1 `Business_Account`. 0 con RT del proyecto. Con Opp: 49, Case: 23, Asset: 18, Order: 5, Contract: 3. Los partner y los ligados a portal son Intocables. Padre `Restrict` de `Mascota__c`. |
| Contact | 150 | Sí | Revisar | 12 ligados a usuarios portal/partner (Intocable). 29 con Cases. 139 son propiedad del admin. |
| Lead | 374 | Sí (RT `Convenio_Empresa`, `Plan_Familiar`) | Borrable (demo) | Casi todos `SDO_Lead_Default`. 18 los posee una cola. 0 convertidos. Sin leads con RT del proyecto. |
| Opportunity | 589 | No | Borrable (demo) | 325 `OpportunityLineItem` (hijos, se borran en cascada). 361 `Closed Won`. Ligadas a 49 Account. |
| Case | 68 | Sí (RT `Reclamo`, `Urgencia`) | Borrable (demo) | Todos `SDO_Service_Case`. 2 son de cola. No hay Case de RT del proyecto. |
| Order | 137 | Sí | Revisar | 92 `Activated`: hay que pasarlos a `Draft` antes de borrar (`[POR DEFINIR]`). 218 `OrderItem`. |
| Contract | 3 | No | Revisar | 1 `Activated`. Hay que pasarlo a `Draft`/`Cancelled` antes de borrar. |
| Asset | 132 | Sí | Borrable (demo) | 14 Product2 los referencian. |
| Product2 | 170 | Sí | Revisar | 169 son demo (10 inactivos). Solo se borran los que no estén en `OrderItem` / `OpportunityLineItem` / `Asset`. `PricebookEntry` se borra antes. `Vacuna__c`/`Plan_Interes__c` los usan como lookup (SetNull). |
| Pricebook2 | 15 | No | Revisar | Standard Price Book es Intocable. El resto son de SDO (Commerce, Portal). 2 Order usan el Standard y 133 usan otros. |
| PricebookEntry | 718 | No | Borrable (demo) | Hijo de Product2 y Pricebook2. Se borra antes que Product2. |
| Task | 108 | Sí (en colas) | Borrable (demo) | Actividades de Account, Contact y Lead. |
| Event | 138 | No | Borrable (demo) | Idem Task. |
| Campaign | 26 | No | Borrable (demo) | 826 `CampaignMember` (se borran en cascada). |
| Entitlement | 9 | No (settings) | Revisar | 8 `Expired` y 1 `Active`. La config `Entitlement.settings` está en `force-app`. |
| BusinessHours | 6 | No | Intocable | No se borra. `Sede__c.Horario_Habil__c` lo referencia. |
| MessagingSession | 1 | Sí | Revisar | `Waiting`, canal `Custom`. `[POR DEFINIR]` si es solo demo. |
| Colas `Cola_*` (11) y grupos `Grupo_Sede_*` (6) | 17 | Sí | Intocable | Las usan sharing rules y el Flow `Cita_AsignarColaSede`. Miembros: 1 por cola de sede y 2 por grupo. |
| Colas y grupos SDO (18 colas, 24 grupos) | 42 | No | Revisar | `[POR DEFINIR]`: se usan en demos de Service, Omni y Messaging. |
| Roles Huellitas | 15 | Sí | Intocable | Los usan sharing rules (`Administradora_*`). |
| Permission sets / PSG del proyecto | 9 / 2 | Sí | Intocable | Se asignan a usuarios de prueba. |
| User | 77 | Parcial | Desactivable | Ver sección 3. |

## 3. Tabla de usuarios

| Grupo | Cantidad | Clasificación | Notas |
|---|---|---|---|
| Admin activo (`trailsignup.41e3283c09039c@salesforce.com`) | 1 | Intocable | Es el usuario de la CLI, con login hoy y dueño del 90% de los datos. |
| System Administrator inactivo | 1 | Desactivable (ya inactivo) | Sin cambios. |
| System Administrator `@example.com` | 8 | Revisar | Activos, sin login. `[POR DEFINIR]` si son admins reales del SDO. |
| Integración de plataforma (Analytics Cloud x2, B2BMA, Sales Insights, SalesforceIQ, Momentum Consent, `CloudIntegrationUser`) | 7 | Intocable | La integración de Analytics tuvo login hoy y `cloud@` el 2026-12-04. |
| `AutomatedProcess` | 4 | Intocable | Usuarios del sistema. |
| `CsnOnly` (Chatter Free) | 1 | Intocable | Usuario del sistema. |
| Guest de sitios | 7 | Intocable | Sin login. Perfiles de Messaging (ESW x2), Commerce, Consumer, Professional, PartnerHub360 y `sfpwebhook`. |
| `PowerPartner` (SDO-Partners) | 4 | Desactivable | Ligados a Contact y Account partner. Se congelan antes de tocar sus Contact. |
| `PowerCustomerSuccess` (Community Plus) | 8 | Desactivable | Ligados a Contact. Mismo orden que los partner. |
| Standard `SDO-Sales` / `SDO-Service` | 6 / 5 | Desactivable | Usuarios demo del SDO. Ninguno hizo login. Poseen 100+ registros (Opportunity, Case, Lead). |
| Standard User (dominio org y `@example.com`) | 15 + 8 | Desactivable | Sin login. Muchos tienen asignado `SDO_Service_Customer360` (22 asignaciones) u otros permission sets. |
| Compañeros del equipo (por email) | 0 | n/a | Todos los emails son `noreply@example.com` o de `salesforce.com`. No hay usuarios con dominio propio ni login reciente aparte del admin. `[POR DEFINIR]`. |
| Usuarios de prueba del proyecto (`@novacasa.demo` / `Huellitas`) | 0 | n/a | No están creados en esta org (RB-base-04 no aplicado). |

**Nota:** un usuario no se puede borrar, solo desactivar. Antes de desactivar a los dueños de datos hay que reasignar o borrar sus registros, porque las colas de sede usan miembros.

## 4. Orden seguro de borrado (hijos antes que padres)

1. `CampaignMember` y luego `Campaign`.
2. `Task` y `Event`.
3. `OrderItem`, y antes pasar los 92 `Order` `Activated` a `Draft` (`[POR DEFINIR]`). Luego `Order`.
4. `Contract`: pasar el `Activated` a `Draft`; luego borrar.
5. `OpportunityLineItem`, luego `Opportunity`.
6. `Case` (antes `MessagingSession` si lo referencia).
7. `Asset`.
8. `Vacuna_Aplicada__c`, `Cita__c`, `Mascota__c` y luego `Sede__c` (hoy vacíos).
9. `PricebookEntry`, luego `Product2` (solo los que no estén en `OrderItem` / `OpportunityLineItem` / `Asset`) y luego `Pricebook2` no estándar `[POR DEFINIR]`.
10. `Lead`.
11. `Contact`, excluyendo los 12 ligados a usuarios portal/partner. Desactivar antes esos usuarios.
12. `Account`, excluyendo los partner y los ligados a portal.
13. Desactivar usuarios (nunca borrar) una vez reasignada o borrada su data.

No tocar: `Sede__c`/`Cola_*`/`Grupo_Sede_*` desplegados, roles y permission sets del proyecto, `BusinessHours`, `Standard Price Book`, `Tipo_Cita__mdt`.

## 5. Pendientes `[POR DEFINIR]`

- Criterio para distinguir la data del SDO de la semilla propia (`CreatedDate`, External Id, `Owner`), dado que todo lo creó el mismo usuario.
- Si los 92 Order `Activated` y el Contract `Activated` pueden pasarse a `Draft`.
- Si los 8 System Administrator `@example.com` son admins reales.
- Qué Pricebooks, colas y grupos de SDO se conservan para demos (Commerce, Service, Omni).
- Si `Pregunta_Preconsulta__c` y `Umbral_Nivel__c` son catálogo a cargar.
- Si el `MessagingSession` y los Entitlement son solo demo.
- Roles `Equipo_*`, `Comercial`, `Tienda`, `Gerencia_General`: confirmar que están desplegados.
- Query de Account ligados a portal y de Product2 en `Lead.Plan_Interes__c` falló (semijoin no soportado); se cubrió con los conteos de Contact.

## 6. Queries ejecutadas (todas con `sf data query -o frente1-sdo --json`)

Conteos: `SELECT COUNT(Id) c FROM <objeto>` para User, Account, Contact, Lead, Opportunity, Case, Product2, Pricebook2, PricebookEntry, Asset, Order, Contract, Task, Event, Campaign, Entitlement, BusinessHours, MessagingSession, Mascota__c, Cita__c, Sede__c, Vacuna_Aplicada__c, Pregunta_Preconsulta__c, Umbral_Nivel__c, OrderItem, OpportunityLineItem. `Tipo_Cita__mdt` se consultó con `SELECT DeveloperName, Label` (CMDT no admite `COUNT(Id)`).

Agrupaciones: `GROUP BY` por RecordType, Owner, Owner.Type, CreatedBy, Status y StageName sobre los objetos estándar. Las muestras usaron `LIMIT` de 5 a 40.

Metadata: SOQL sobre RecordType, Group (Queue y Regular), QueueSobject, GroupMember, UserRole, PermissionSet, PermissionSetGroup y PermissionSetAssignment.

Usuarios y bloqueos: agrupación de User por Profile, IsActive, UserType y rol; semijoins de Product2 contra OrderItem, OpportunityLineItem, PricebookEntry y Asset; conteos de Order/Contract `Activated` y de Contact/Account con Order, Contract, Case, Opportunity y Asset.

El SOQL completo, en orden de ejecución:

```
SELECT COUNT(Id) c FROM User
SELECT COUNT(Id) c FROM Account
SELECT COUNT(Id) c FROM Contact
SELECT COUNT(Id) c FROM Lead
SELECT COUNT(Id) c FROM Opportunity
SELECT COUNT(Id) c FROM Case
SELECT COUNT(Id) c FROM Product2
SELECT COUNT(Id) c FROM Pricebook2
SELECT COUNT(Id) c FROM PricebookEntry
SELECT COUNT(Id) c FROM Asset
SELECT COUNT(Id) c FROM Order
SELECT COUNT(Id) c FROM Contract
SELECT COUNT(Id) c FROM Task
SELECT COUNT(Id) c FROM Event
SELECT COUNT(Id) c FROM Campaign
SELECT COUNT(Id) c FROM Entitlement
SELECT COUNT(Id) c FROM BusinessHours
SELECT COUNT(Id) c FROM MessagingSession
SELECT COUNT(Id) c FROM Mascota__c
SELECT COUNT(Id) c FROM Cita__c
SELECT COUNT(Id) c FROM Sede__c
SELECT COUNT(Id) c FROM Vacuna_Aplicada__c
SELECT COUNT(Id) c FROM Pregunta_Preconsulta__c
SELECT COUNT(Id) c FROM Umbral_Nivel__c
SELECT COUNT(Id) c FROM OrderItem
SELECT COUNT(Id) c FROM OpportunityLineItem
SELECT COUNT(Id) c FROM Tipo_Cita__mdt
SELECT RecordType.DeveloperName rt, COUNT(Id) c FROM Account GROUP BY RecordType.DeveloperName
SELECT Owner.Name o, COUNT(Id) c FROM Account GROUP BY Owner.Name
SELECT CreatedBy.Name o, COUNT(Id) c FROM Account GROUP BY CreatedBy.Name
SELECT Owner.Name o, COUNT(Id) c FROM Contact GROUP BY Owner.Name
SELECT CreatedBy.Name o, COUNT(Id) c FROM Contact GROUP BY CreatedBy.Name
SELECT RecordType.DeveloperName rt, Status s, COUNT(Id) c FROM Lead GROUP BY RecordType.DeveloperName, Status
SELECT Owner.Type t, COUNT(Id) c FROM Lead GROUP BY Owner.Type
SELECT CreatedBy.Name o, COUNT(Id) c FROM Lead GROUP BY CreatedBy.Name
SELECT StageName s, COUNT(Id) c FROM Opportunity GROUP BY StageName
SELECT CreatedBy.Name o, COUNT(Id) c FROM Opportunity GROUP BY CreatedBy.Name
SELECT RecordType.DeveloperName rt, Status s, COUNT(Id) c FROM Case GROUP BY RecordType.DeveloperName, Status
SELECT Owner.Type t, COUNT(Id) c FROM Case GROUP BY Owner.Type
SELECT CreatedBy.Name o, COUNT(Id) c FROM Case GROUP BY CreatedBy.Name
SELECT Status s, COUNT(Id) c FROM Order GROUP BY Status
SELECT CreatedBy.Name o, COUNT(Id) c FROM Order GROUP BY CreatedBy.Name
SELECT Status s, COUNT(Id) c FROM Contract GROUP BY Status
SELECT Status s, COUNT(Id) c FROM Asset GROUP BY Status
SELECT CreatedBy.Name o, COUNT(Id) c FROM Asset GROUP BY CreatedBy.Name
SELECT IsActive a, CreatedBy.Name o, COUNT(Id) c FROM Product2 GROUP BY IsActive, CreatedBy.Name
SELECT Family f, COUNT(Id) c FROM Product2 GROUP BY Family
SELECT Name, IsStandard, IsActive FROM Pricebook2 LIMIT 20
SELECT CreatedBy.Name o, COUNT(Id) c FROM Task GROUP BY CreatedBy.Name
SELECT CreatedBy.Name o, COUNT(Id) c FROM Event GROUP BY CreatedBy.Name
SELECT Status s, COUNT(Id) c FROM Campaign GROUP BY Status
SELECT Name, Status FROM Entitlement LIMIT 5
SELECT Name, IsDefault, IsActive FROM BusinessHours LIMIT 10
SELECT Status, ChannelType, OwnerId FROM MessagingSession LIMIT 5
SELECT SobjectType, DeveloperName, IsActive FROM RecordType WHERE SobjectType IN ('Account','Lead','Case') ORDER BY SobjectType, DeveloperName
SELECT DeveloperName FROM Group WHERE Type='Queue' ORDER BY DeveloperName
SELECT DeveloperName FROM Group WHERE Type='Regular' ORDER BY DeveloperName
SELECT Queue.DeveloperName q, COUNT(Id) c FROM QueueSobject GROUP BY Queue.DeveloperName
SELECT DeveloperName FROM UserRole ORDER BY DeveloperName
SELECT Name FROM PermissionSet WHERE IsOwnedByProfile=false AND NamespacePrefix=null ORDER BY Name
SELECT DeveloperName, Status FROM PermissionSetGroup ORDER BY DeveloperName
SELECT PermissionSet.Name n, COUNT(Id) c FROM PermissionSetAssignment WHERE PermissionSet.IsOwnedByProfile=false AND PermissionSet.NamespacePrefix=null GROUP BY PermissionSet.Name
SELECT Group.DeveloperName g, COUNT(Id) c FROM GroupMember WHERE Group.Type IN ('Queue','Regular') GROUP BY Group.DeveloperName
SELECT Profile.Name p, IsActive a, UserType t, COUNT(Id) c FROM User GROUP BY Profile.Name, IsActive, UserType
SELECT UserRole.DeveloperName r, IsActive a, COUNT(Id) c FROM User GROUP BY UserRole.DeveloperName, IsActive
SELECT Username, Email, Profile.Name, UserType, IsActive, LastLoginDate, ContactId FROM User WHERE IsActive=true AND UserType='Standard' ORDER BY LastLoginDate DESC NULLS LAST LIMIT 40
SELECT Username, Profile.Name, UserType, IsActive, ContactId FROM User WHERE UserType!='Standard' LIMIT 40
SELECT COUNT(Id) c FROM User WHERE ContactId!=null
SELECT CreatedBy.Name o, COUNT(Id) c FROM User GROUP BY CreatedBy.Name
SELECT COUNT(Id) c FROM Order WHERE Status='Activated'
SELECT COUNT(Id) c FROM Contract WHERE Status='Activated'
SELECT COUNT(Id) c FROM Product2 WHERE Id IN (SELECT Product2Id FROM OrderItem)
SELECT COUNT(Id) c FROM Product2 WHERE Id IN (SELECT Product2Id FROM OpportunityLineItem)
SELECT COUNT(Id) c FROM Product2 WHERE Id IN (SELECT Product2Id FROM PricebookEntry)
SELECT COUNT(Id) c FROM Product2 WHERE Id IN (SELECT Product2Id FROM Asset)
SELECT COUNT(Id) c FROM Product2 WHERE Id IN (SELECT Plan_Interes__c FROM Lead)
SELECT COUNT(Id) c FROM Contact WHERE Id IN (SELECT ContactId FROM User WHERE ContactId!=null)
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE Id IN (SELECT ContactId FROM User WHERE ContactId!=null))
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Order)
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Contract)
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Case)
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Opportunity)
SELECT COUNT(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Asset)
SELECT COUNT(Id) c FROM Contact WHERE Id IN (SELECT ContactId FROM Case)
SELECT COUNT(Id) c FROM Case WHERE Id IN (SELECT CaseId FROM MessagingSession)
SELECT Pricebook2.Name n, COUNT(Id) c FROM Order GROUP BY Pricebook2.Name
SELECT COUNT(Id) c FROM CampaignMember
SELECT Owner.Type t, COUNT(Id) c FROM Opportunity GROUP BY Owner.Type
SELECT Username,Email,Profile.Name,UserType,IsActive,LastLoginDate,CreatedDate,ContactId,UserRole.DeveloperName,IsPortalEnabled FROM User ORDER BY UserType,Profile.Name
SELECT DeveloperName, Label FROM Tipo_Cita__mdt
SELECT Name FROM PermissionSet WHERE Name LIKE 'Huellitas%' OR Name IN ('Administracion_precios','Asesor_convenios','Asesor_planes')
SELECT DeveloperName FROM PermissionSetGroup WHERE DeveloperName LIKE 'Grupo_%'
SELECT Count(Id) c FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE Id IN (SELECT ContactId FROM User WHERE ContactId!=null))
SELECT COUNT(Id) c FROM Account WHERE IsPartner=true
SELECT COUNT(Id) c FROM Lead WHERE Id!=null AND IsConverted=true
SELECT COUNT(Id) c FROM Case WHERE Owner.Type='Queue'
SELECT Owner.Name o, COUNT(Id) c FROM Opportunity GROUP BY Owner.Name
```
