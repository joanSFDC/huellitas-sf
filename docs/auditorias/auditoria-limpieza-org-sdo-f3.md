# Auditoría de limpieza de la org `sdo-f3`

Auditoría de solo lectura antes de cargar la semilla de datos de prueba. No se borró, actualizó ni desplegó nada: solo `sf org display` y `sf data query --json`.

- **Org:** `sdo-f3` · usuario `jvelasquezpi@huellitas.com` · Id `00Dg800000UCbLtEAL` · `https://trailsignup-33fd5c720f378d.my.salesforce.com`
- **Fecha:** 2026-12-07
- **Base de comparación:** `force-app` de `main` al commit `1c52aa2` (PR #20).
- **Consultas:** 198 (lista al final). Las que fallaron son agrupaciones que no aplican al objeto (por ejemplo, `Owner` o `RecordType` en objetos que no los tienen).
- **graphify:** instalado, pero el `.graphifyignore` del repo excluye `force-app/`, así que el grafo no cubre la metadata. El mapa se hizo con lecturas puntuales de `force-app`.

## Hallazgos clave

1. **Los objetos propios de Huellitas están vacíos**, salvo `Sede__c`: tiene las 6 sedes de la semilla (BOG, CHI, MED, ENV, CAL, BUC), creadas con el RB-base-03. No hay mascotas, citas, vacunas, preguntas de preconsulta ni umbrales.
2. **Casi todo lo demás es demostración de la plantilla SDO**, creado en 2026 por la cuenta que aprovisionó la org (aparece como Juan Diego Velasquez): 52 cuentas, 120 contactos, 374 Leads, 589 oportunidades, 68 casos, 170 productos, 97 órdenes, 132 activos, 26 campañas, etc. Los tipos de registro de esos datos son de la plantilla (`SDO_Account_Simple`, `SDO_Contact`, `SDO_Lead_Default`, `SimpleOpportunity`, `SDO_Service_Case`).
3. **Bloqueos para borrar:**
   - 52 órdenes y 2 contratos están `Activated`: no se pueden borrar sin pasarlos antes a borrador.
   - 31 productos están en `OrderItem`, 12 en `OpportunityLineItem` y 14 en `Asset`.
   - 4 cuentas y 11 contactos están ligados a usuarios de portal activos (7 Customer Community Plus y 4 Partner).
   - Las relaciones de `force-app` que impiden borrar (`Cita__c` → Mascota y Sede, `Case` → Sede, `Mascota__c` → Account) hoy no bloquean nada: no hay mascotas, citas ni casos con sede.
4. **Datos que se deben conservar:**
   - Las 6 sedes (semilla y clave de los Flows por `Codigo__c`).
   - Los 2 productos "Vacuna A (ejemplo)" y "Vacuna B (ejemplo)", familia Vacuna, creados por Juan Florez el 04-12 `[POR DEFINIR]`.
   - El catálogo de precios estándar.
   - Los horarios hábiles (no se borran por API).
5. **La SDO no está sincronizada con `main`:**
   - Están los 6 objetos propios, los 6 tipos de registro (Account Hogar y Empresa, Lead Plan familiar y Convenio, Case Reclamo y Urgencia) y 2 de los 8 Flows (`FL_Mascota_Registrar` y `FL_Vacunas_Consultar`, inactivos).
   - Faltan las 11 colas, los 6 grupos, los 15 roles, los 9 permission sets, los 2 grupos de permission sets, 6 Flows del frente 2 y `Tipo_Cita__mdt`.
   - Es falta de despliegue, no un problema de la org. Hay que desplegar `main` antes de cargar la semilla.
6. **Usuarios:** 75 (74 activos). Solo 2 personas reales del equipo entran a la org (Juan Diego Velasquez y Juan Florez); los otros 72 activos son de la plantilla: integraciones, guests de 6 sitios, portal y usuarios de demostración sin ningún inicio de sesión.

## Tabla por objeto

| Objeto | En force-app | Registros | Clasificación | Dependencias / Riesgo |
|---|---|---|---|---|
| `Sede__c` | Sí | 6 | Intocable | Son la semilla (RB-base-03); los Flows buscan por `Codigo__c`. Ninguna cita, caso ni vacuna las usa |
| `Mascota__c` | Sí | 0 | Nada que borrar | — |
| `Vacuna_Aplicada__c` | Sí | 0 | Nada que borrar | — |
| `Cita__c` | Sí | 0 | Nada que borrar | — |
| `Pregunta_Preconsulta__c` | Sí | 0 | Nada que borrar | — |
| `Umbral_Nivel__c` | Sí | 0 | Nada que borrar | Existe en la org sin registros |
| `Tipo_Cita__mdt` | Sí | — | Intocable | No está desplegado en la org (metadata) |
| Account | Sí | 52 | Borrable, salvo 4 → Revisar | 4 cuentas con usuarios de portal activos (Acme Partners, Omega, Inc., Displaytech, Green Fields Media). Al borrar una cuenta se van sus contactos, oportunidades y casos; las órdenes y contratos activados lo impiden |
| Contact | Sí | 120 | Borrable, salvo 11 → Revisar | 11 ligados a usuarios de portal; 8 con `Individual` |
| AccountContactRelation | No | 97 | Borrable (con sus contactos) | Las 97 son directas: se borran con el contacto |
| Lead | Sí | 374 | Borrable | 18 de colas de la plantilla; todos `SDO_Lead_Default` o sin tipo |
| Opportunity | No | 589 | Borrable | Sus 325 productos de oportunidad se borran con ella |
| OpportunityLineItem | No | 325 | Borrable | Bloquea borrar 12 productos mientras exista |
| Case | Sí | 68 | Borrable | Todos `SDO_Service_Case`; 1 con Entitlement; 0 con sede |
| Entitlement | No | 9 | Borrable | 7 vencidos y 2 activos; borrar después de los casos |
| Product2 | Sí | 170 | Revisar | 31 en `OrderItem`, 12 en `OpportunityLineItem`, 14 en `Asset`. Conservar los 2 de familia Vacuna `[POR DEFINIR]` |
| Pricebook2 | No | 15 | Borrable, salvo el estándar → Intocable | El catálogo estándar no se borra |
| PricebookEntry | No | 746 | Borrable | Bloqueada mientras la usen `OrderItem` u `OpportunityLineItem` |
| Asset | Sí | 132 | Borrable | Bloquea borrar 14 productos mientras exista |
| Order | Sí | 97 | Revisar | 52 `Activated`: hay que pasarlas a borrador antes de borrar (fuera de esta auditoría) |
| OrderItem | No | 123 | Revisar | Se borran con su orden en borrador |
| Contract | No | 4 | Revisar | 2 `Activated` |
| Task | No | 101 | Borrable | — |
| Event | No | 63 | Borrable | — |
| Campaign | No | 26 | Borrable | Tipos de la plantilla (padre, hija, partner) |
| BusinessHours | No (lo usa `Sede__c`) | 6 | Intocable | No se borran; "24/7 Follow-The-Sun Service" es el predeterminado. El frente 1 crea los de Huellitas |
| MessagingSession / MessagingEndUser | Sí (campo) | 0 / 0 | Nada que borrar | — |
| Individual / ContactPointTypeConsent | No | 12 / 0 | Revisar | 8 individuos ligados a contactos de demostración; se pueden borrar con ellos `[POR DEFINIR]` |
| User | No | 75 | Desactivable / Intocable | Ver la tabla de usuarios |

## Metadata de `force-app` presente en la org

| Tipo | En `force-app` | En `sdo-f3` | Faltan |
|---|---|---|---|
| Objetos propios | 7 | 6 | `Tipo_Cita__mdt` |
| Tipos de registro | 6 | 6 | — (Account y Lead los creó Juan Florez el 30-11) |
| Colas | 11 | 0 | Todas (la org tiene 18 colas de la plantilla) |
| Grupos públicos | 6 | 0 | Todos |
| Roles | 15 | 0 | Todos (la org tiene 77 roles de la plantilla) |
| Permission sets | 9 | 0 | Todos |
| Grupos de permission sets | 2 | 0 | Todos |
| Flows | 8 | 2 (inactivos) | `Cita_Agendar`, `Cita_AsignarColaSede`, `Cita_ConsultarHorariosLibres`, `Cita_HorariosDelDia`, `Fecha_ObtenerHoy`, `Mascota_ListarPorContacto` |

## Tabla de usuarios

| Grupo | Cantidad | Ejemplos | Clasificación | Motivo |
|---|---|---|---|---|
| Equipo Huellitas | 2 | Juan Diego Velasquez, Juan Florez (System Administrator, último acceso 07-12) | Intocable | Personas reales del equipo |
| Integraciones del sistema | 8 | Integration User (Analytics, último acceso 06-12), Security User, Insights Integration, B2BMA Integration, SalesforceIQ Integration, Momentum Consent User, Platform Integration User, Chatter Expert | Intocable | Los usan funciones de la plataforma |
| Procesos automáticos | 4 | Automated Process, System, Data.com Clean, Commerce | Intocable | Usuarios internos de Salesforce |
| Guests de sitios | 6 | SDO Consumer, SDO Professional, PartnerHub360, SDO B2B Commerce Enhanced, ESW SDO Messaging, sfpwebhook | Intocable | Ligados a 6 comunidades activas |
| Portal (Customer Community Plus) | 7 | Lauren Bailey, Andrea Bowden, Wes Chopra… | Desactivable | Ligados a contactos y cuentas de demostración; dueños de órdenes (Lauren Bailey tiene 56). Desactivarlos libera esas cuentas y contactos |
| Portal (Partner) | 4 | Paul Partner, Sarah Phillips, Adam Mercer, Joyce Turner | Desactivable | Igual que el anterior |
| Demostración de ventas y servicio | 11 | Ely East, Cindy Central, Steven Service, Jay Service, Bill South… | Desactivable | Sin inicios de sesión; dueños de registros de demostración |
| Demostración "Standard User" | 23 | Harry Long, Mary Adams, Acme Dispatcher… | Desactivable | Sin inicios de sesión |
| Administradores de la plantilla | 9 | Elliott Executive, Sue Marketing, Vance Channel, Quentin Engineer, Alf Operations, Alan Reed, Mark Watson, Einstein User, Einstein Helper | Revisar `[POR DEFINIR]` | Sin inicios de sesión, pero algunos pueden estar ligados a funciones de demostración (Einstein) |
| Inactivo | 1 | Rider Bot | Ya desactivado | — |

Ningún usuario de Huellitas está referenciado por la metadata: `Sede__c.Administradora__c` está vacío en las 6 sedes y no hay citas con veterinario.

## Orden seguro de borrado (hijos antes que padres)

Los pasos que cambian estados (órdenes y contratos a borrador, desactivar usuarios) también son cambios y quedan fuera de esta auditoría.

1. **Actividades:** Task y Event.
2. **Campañas:** Campaign (sus miembros se borran con ella).
3. **Oportunidades:** OpportunityLineItem y luego Opportunity.
4. **Órdenes:** pasar las 52 órdenes `Activated` a borrador; borrar OrderItem y luego Order.
5. **Contratos:** pasar los 2 `Activated` a borrador; borrar Contract.
6. **Casos y derechos:** Case y luego Entitlement.
7. **Activos:** Asset.
8. **Precios:** PricebookEntry de los catálogos no estándar; luego los Pricebook2 no estándar.
9. **Productos:** Product2 que ya no estén en uso, menos los 2 de familia Vacuna `[POR DEFINIR]`. Alternativa: desactivarlos en vez de borrarlos.
10. **Leads:** Lead.
11. **Portal:** desactivar los 11 usuarios de portal.
12. **Clientes:** Contact (se llevan sus `AccountContactRelation`) y luego Account.
13. **Usuarios de demostración:** desactivar (no se borran).

**No se tocan:** `Sede__c`, BusinessHours, el catálogo de precios estándar, los usuarios del equipo, integraciones, procesos automáticos y guests.

## Pendientes `[POR DEFINIR]`

1. **Productos "Vacuna A (ejemplo)" y "Vacuna B (ejemplo)":** ¿son datos de prueba de `FL_Vacunas_Consultar` que conviene conservar, o los reemplaza la semilla? Los creó Juan Florez el 04-12.
2. **Administradores de la plantilla** (Einstein User, Einstein Helper, Mark Watson y otros): ¿se desactivan o los usa alguna función de la SDO?
3. **Individual (12):** ¿se borran con los contactos de demostración o se conservan para pruebas de consentimiento del frente 4?
4. **Productos en uso:** ¿se borran después de limpiar órdenes, oportunidades y activos, o solo se desactivan?
5. **Sincronizar `main`** antes de la semilla: faltan colas, grupos, roles, permission sets, 6 Flows y `Tipo_Cita__mdt`.

## Consultas ejecutadas

Todas con `sf data query --target-org sdo-f3 --json`. "No aplica" = el objeto no tiene ese campo o relación (por ejemplo, `Owner` en Product2).

| # | Consulta | Resultado |
|---|---|---|
| 1 | `SELECT COUNT(Id) n FROM Sede__c` | 1 filas |
| 2 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Sede__c GROUP BY RecordType.DeveloperName` | No aplica |
| 3 | `SELECT Owner.Type t, COUNT(Id) n FROM Sede__c GROUP BY Owner.Type` | 1 filas |
| 4 | `SELECT Owner.Name nm, COUNT(Id) n FROM Sede__c GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 5 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Sede__c GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 6 | `SELECT IsActive__c s, COUNT(Id) n FROM Sede__c GROUP BY IsActive__c ORDER BY COUNT(Id) DESC LIMIT 10` | 1 filas |
| 7 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Sede__c GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 8 | `SELECT COUNT(Id) n FROM Mascota__c` | 1 filas |
| 9 | `SELECT COUNT(Id) n FROM Vacuna_Aplicada__c` | 1 filas |
| 10 | `SELECT COUNT(Id) n FROM Cita__c` | 1 filas |
| 11 | `SELECT COUNT(Id) n FROM Pregunta_Preconsulta__c` | 1 filas |
| 12 | `SELECT COUNT(Id) n FROM Umbral_Nivel__c` | 1 filas |
| 13 | `SELECT COUNT(Id) n FROM User` | 1 filas |
| 14 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM User GROUP BY RecordType.DeveloperName` | No aplica |
| 15 | `SELECT Owner.Type t, COUNT(Id) n FROM User GROUP BY Owner.Type` | No aplica |
| 16 | `SELECT Owner.Name nm, COUNT(Id) n FROM User GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 17 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM User GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 3 filas |
| 18 | `SELECT IsActive s, COUNT(Id) n FROM User GROUP BY IsActive ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 19 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM User GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 20 | `SELECT COUNT(Id) n FROM Account` | 1 filas |
| 21 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Account GROUP BY RecordType.DeveloperName` | 4 filas |
| 22 | `SELECT Owner.Type t, COUNT(Id) n FROM Account GROUP BY Owner.Type` | No aplica |
| 23 | `SELECT Owner.Name nm, COUNT(Id) n FROM Account GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 24 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Account GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 2 filas |
| 25 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Account GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 26 | `SELECT COUNT(Id) n FROM Contact` | 1 filas |
| 27 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Contact GROUP BY RecordType.DeveloperName` | 3 filas |
| 28 | `SELECT Owner.Type t, COUNT(Id) n FROM Contact GROUP BY Owner.Type` | No aplica |
| 29 | `SELECT Owner.Name nm, COUNT(Id) n FROM Contact GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 30 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Contact GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 31 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Contact GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 32 | `SELECT COUNT(Id) n FROM Lead` | 1 filas |
| 33 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Lead GROUP BY RecordType.DeveloperName` | 2 filas |
| 34 | `SELECT Owner.Type t, COUNT(Id) n FROM Lead GROUP BY Owner.Type` | 2 filas |
| 35 | `SELECT Owner.Name nm, COUNT(Id) n FROM Lead GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 36 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Lead GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 37 | `SELECT Status s, COUNT(Id) n FROM Lead GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 7 filas |
| 38 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Lead GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 39 | `SELECT COUNT(Id) n FROM Opportunity` | 1 filas |
| 40 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Opportunity GROUP BY RecordType.DeveloperName` | 3 filas |
| 41 | `SELECT Owner.Type t, COUNT(Id) n FROM Opportunity GROUP BY Owner.Type` | No aplica |
| 42 | `SELECT Owner.Name nm, COUNT(Id) n FROM Opportunity GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 43 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Opportunity GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 44 | `SELECT StageName s, COUNT(Id) n FROM Opportunity GROUP BY StageName ORDER BY COUNT(Id) DESC LIMIT 10` | 10 filas |
| 45 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Opportunity GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 46 | `SELECT COUNT(Id) n FROM Case` | 1 filas |
| 47 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Case GROUP BY RecordType.DeveloperName` | 1 filas |
| 48 | `SELECT Owner.Type t, COUNT(Id) n FROM Case GROUP BY Owner.Type` | 2 filas |
| 49 | `SELECT Owner.Name nm, COUNT(Id) n FROM Case GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 50 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Case GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 51 | `SELECT Status s, COUNT(Id) n FROM Case GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 5 filas |
| 52 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Case GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 53 | `SELECT COUNT(Id) n FROM Product2` | 1 filas |
| 54 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Product2 GROUP BY RecordType.DeveloperName` | No aplica |
| 55 | `SELECT Owner.Type t, COUNT(Id) n FROM Product2 GROUP BY Owner.Type` | No aplica |
| 56 | `SELECT Owner.Name nm, COUNT(Id) n FROM Product2 GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 57 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Product2 GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 3 filas |
| 58 | `SELECT IsActive s, COUNT(Id) n FROM Product2 GROUP BY IsActive ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 59 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Product2 GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 60 | `SELECT COUNT(Id) n FROM Pricebook2` | 1 filas |
| 61 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Pricebook2 GROUP BY RecordType.DeveloperName` | No aplica |
| 62 | `SELECT Owner.Type t, COUNT(Id) n FROM Pricebook2 GROUP BY Owner.Type` | No aplica |
| 63 | `SELECT Owner.Name nm, COUNT(Id) n FROM Pricebook2 GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 64 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Pricebook2 GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 65 | `SELECT IsActive s, COUNT(Id) n FROM Pricebook2 GROUP BY IsActive ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 66 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Pricebook2 GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 67 | `SELECT COUNT(Id) n FROM PricebookEntry` | 1 filas |
| 68 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM PricebookEntry GROUP BY RecordType.DeveloperName` | No aplica |
| 69 | `SELECT Owner.Type t, COUNT(Id) n FROM PricebookEntry GROUP BY Owner.Type` | No aplica |
| 70 | `SELECT Owner.Name nm, COUNT(Id) n FROM PricebookEntry GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 71 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM PricebookEntry GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 72 | `SELECT IsActive s, COUNT(Id) n FROM PricebookEntry GROUP BY IsActive ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 73 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM PricebookEntry GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 74 | `SELECT COUNT(Id) n FROM Asset` | 1 filas |
| 75 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Asset GROUP BY RecordType.DeveloperName` | No aplica |
| 76 | `SELECT Owner.Type t, COUNT(Id) n FROM Asset GROUP BY Owner.Type` | No aplica |
| 77 | `SELECT Owner.Name nm, COUNT(Id) n FROM Asset GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 78 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Asset GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 79 | `SELECT Status s, COUNT(Id) n FROM Asset GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 6 filas |
| 80 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Asset GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 81 | `SELECT COUNT(Id) n FROM Order` | 1 filas |
| 82 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Order GROUP BY RecordType.DeveloperName` | 1 filas |
| 83 | `SELECT Owner.Type t, COUNT(Id) n FROM Order GROUP BY Owner.Type` | 1 filas |
| 84 | `SELECT Owner.Name nm, COUNT(Id) n FROM Order GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 5 filas |
| 85 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Order GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 86 | `SELECT Status s, COUNT(Id) n FROM Order GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 87 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Order GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 88 | `SELECT COUNT(Id) n FROM OrderItem` | 1 filas |
| 89 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM OrderItem GROUP BY RecordType.DeveloperName` | No aplica |
| 90 | `SELECT Owner.Type t, COUNT(Id) n FROM OrderItem GROUP BY Owner.Type` | No aplica |
| 91 | `SELECT Owner.Name nm, COUNT(Id) n FROM OrderItem GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 92 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM OrderItem GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 93 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM OrderItem GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 94 | `SELECT COUNT(Id) n FROM OpportunityLineItem` | 1 filas |
| 95 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM OpportunityLineItem GROUP BY RecordType.DeveloperName` | No aplica |
| 96 | `SELECT Owner.Type t, COUNT(Id) n FROM OpportunityLineItem GROUP BY Owner.Type` | No aplica |
| 97 | `SELECT Owner.Name nm, COUNT(Id) n FROM OpportunityLineItem GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 98 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM OpportunityLineItem GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 99 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM OpportunityLineItem GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 100 | `SELECT COUNT(Id) n FROM Contract` | 1 filas |
| 101 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Contract GROUP BY RecordType.DeveloperName` | 1 filas |
| 102 | `SELECT Owner.Type t, COUNT(Id) n FROM Contract GROUP BY Owner.Type` | No aplica |
| 103 | `SELECT Owner.Name nm, COUNT(Id) n FROM Contract GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 2 filas |
| 104 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Contract GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 105 | `SELECT Status s, COUNT(Id) n FROM Contract GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 106 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Contract GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 107 | `SELECT COUNT(Id) n FROM Task` | 1 filas |
| 108 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Task GROUP BY RecordType.DeveloperName` | No aplica |
| 109 | `SELECT Owner.Type t, COUNT(Id) n FROM Task GROUP BY Owner.Type` | 1 filas |
| 110 | `SELECT Owner.Name nm, COUNT(Id) n FROM Task GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 4 filas |
| 111 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Task GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 112 | `SELECT Status s, COUNT(Id) n FROM Task GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 3 filas |
| 113 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Task GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 114 | `SELECT COUNT(Id) n FROM Event` | 1 filas |
| 115 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Event GROUP BY RecordType.DeveloperName` | 1 filas |
| 116 | `SELECT Owner.Type t, COUNT(Id) n FROM Event GROUP BY Owner.Type` | 1 filas |
| 117 | `SELECT Owner.Name nm, COUNT(Id) n FROM Event GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 3 filas |
| 118 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Event GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 119 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Event GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 120 | `SELECT COUNT(Id) n FROM Campaign` | 1 filas |
| 121 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Campaign GROUP BY RecordType.DeveloperName` | 4 filas |
| 122 | `SELECT Owner.Type t, COUNT(Id) n FROM Campaign GROUP BY Owner.Type` | No aplica |
| 123 | `SELECT Owner.Name nm, COUNT(Id) n FROM Campaign GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 3 filas |
| 124 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Campaign GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 125 | `SELECT Status s, COUNT(Id) n FROM Campaign GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 3 filas |
| 126 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Campaign GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 127 | `SELECT COUNT(Id) n FROM Entitlement` | 1 filas |
| 128 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM Entitlement GROUP BY RecordType.DeveloperName` | No aplica |
| 129 | `SELECT Owner.Type t, COUNT(Id) n FROM Entitlement GROUP BY Owner.Type` | No aplica |
| 130 | `SELECT Owner.Name nm, COUNT(Id) n FROM Entitlement GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 131 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM Entitlement GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 2 filas |
| 132 | `SELECT Status s, COUNT(Id) n FROM Entitlement GROUP BY Status ORDER BY COUNT(Id) DESC LIMIT 10` | 2 filas |
| 133 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM Entitlement GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 134 | `SELECT COUNT(Id) n FROM BusinessHours` | 1 filas |
| 135 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM BusinessHours GROUP BY RecordType.DeveloperName` | No aplica |
| 136 | `SELECT Owner.Type t, COUNT(Id) n FROM BusinessHours GROUP BY Owner.Type` | No aplica |
| 137 | `SELECT Owner.Name nm, COUNT(Id) n FROM BusinessHours GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 138 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM BusinessHours GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 139 | `SELECT IsActive s, COUNT(Id) n FROM BusinessHours GROUP BY IsActive ORDER BY COUNT(Id) DESC LIMIT 10` | 1 filas |
| 140 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM BusinessHours GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 141 | `SELECT COUNT(Id) n FROM MessagingSession` | 1 filas |
| 142 | `SELECT COUNT(Id) n FROM MessagingEndUser` | 1 filas |
| 143 | `SELECT COUNT(Id) n FROM AccountContactRelation` | 1 filas |
| 144 | `SELECT RecordType.DeveloperName rt, COUNT(Id) n FROM AccountContactRelation GROUP BY RecordType.DeveloperName` | No aplica |
| 145 | `SELECT Owner.Type t, COUNT(Id) n FROM AccountContactRelation GROUP BY Owner.Type` | No aplica |
| 146 | `SELECT Owner.Name nm, COUNT(Id) n FROM AccountContactRelation GROUP BY Owner.Name ORDER BY COUNT(Id) DESC LIMIT 5` | No aplica |
| 147 | `SELECT CreatedBy.Name nm, COUNT(Id) n FROM AccountContactRelation GROUP BY CreatedBy.Name ORDER BY COUNT(Id) DESC LIMIT 5` | 1 filas |
| 148 | `SELECT CALENDAR_YEAR(CreatedDate) y, COUNT(Id) n FROM AccountContactRelation GROUP BY CALENDAR_YEAR(CreatedDate)` | 1 filas |
| 149 | `SELECT SobjectType, DeveloperName FROM RecordType WHERE DeveloperName IN ('Empresa','Hogar','Reclamo','Urgencia','Convenio_Empresa','Plan_Familiar')` | 6 filas |
| 150 | `SELECT DeveloperName FROM Group WHERE Type='Queue' AND DeveloperName IN ('Cola_Bogota','Cola_Bucaramanga','Cola_Cali','Cola_Chia','Cola_Convenios','Cola_Envigado','Cola_Interesados_Bogota_Chia','Cola_Interesados_Cali_Bucaramanga','Cola_Interesados_Medellin_Envigado','Cola_Medellin','Cola_Urgencias_Chapinero')` | 0 filas |
| 151 | `SELECT DeveloperName FROM Group WHERE Type='Regular' AND DeveloperName IN ('Grupo_Sede_Bogota','Grupo_Sede_Bucaramanga','Grupo_Sede_Cali','Grupo_Sede_Chia','Grupo_Sede_Envigado','Grupo_Sede_Medellin')` | 0 filas |
| 152 | `SELECT DeveloperName FROM UserRole WHERE DeveloperName IN ('Administradora_Bogota','Administradora_Bucaramanga','Administradora_Cali','Administradora_Chia','Administradora_Envigado','Administradora_Medellin','Comercial','Equipo_Bogota','Equipo_Bucaramanga','Equipo_Cali','Equipo_Chia','Equipo_Envigado','Equipo_Medellin','Gerencia_General','Tienda')` | 0 filas |
| 153 | `SELECT Name FROM PermissionSet WHERE Name IN ('Administracion_precios','Asesor_convenios','Asesor_planes','Huellitas_Administradora','Huellitas_Agente','Huellitas_EncargadoTienda','Huellitas_Gerencia','Huellitas_Recepcion','Huellitas_Veterinario')` | 0 filas |
| 154 | `SELECT DeveloperName FROM PermissionSetGroup WHERE DeveloperName IN ('Grupo_Administradora','Grupo_Tienda')` | 0 filas |
| 155 | `SELECT ApiName, IsActive FROM FlowDefinitionView WHERE ApiName IN ('Cita_Agendar','Cita_AsignarColaSede','Cita_ConsultarHorariosLibres','Cita_HorariosDelDia','FL_Mascota_Registrar','FL_Vacunas_Consultar','Fecha_ObtenerHoy','Mascota_ListarPorContacto')` | 2 filas |
| 156 | `SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN ('Cita__c','Mascota__c','Pregunta_Preconsulta__c','Sede__c','Tipo_Cita__mdt','Umbral_Nivel__c','Vacuna_Aplicada__c')` | 6 filas |
| 157 | `SELECT COUNT(Id) n FROM Group WHERE Type='Queue'` | 1 filas |
| 158 | `SELECT COUNT(Id) n FROM UserRole` | 1 filas |
| 159 | `SELECT COUNT(Id) n FROM PermissionSet WHERE IsOwnedByProfile = false AND IsCustom = true` | 1 filas |
| 160 | `SELECT Profile.Name p, IsActive a, UserType t, COUNT(Id) n FROM User GROUP BY Profile.Name, IsActive, UserType ORDER BY COUNT(Id) DESC` | 22 filas |
| 161 | `SELECT UserType t, IsActive a, COUNT(Id) n FROM User GROUP BY UserType, IsActive` | 8 filas |
| 162 | `SELECT Name, Username, Email, Profile.Name, UserRole.Name, LastLoginDate, CreatedDate FROM User WHERE IsActive = true AND UserType = 'Standard' ORDER BY LastLoginDate DESC NULLS LAST` | 51 filas |
| 163 | `SELECT Name, Username, UserType, Profile.Name, ContactId, AccountId, LastLoginDate FROM User WHERE IsActive = true AND UserType != 'Standard' ORDER BY UserType` | 23 filas |
| 164 | `SELECT COUNT(Id) n FROM Contact WHERE Id IN (SELECT ContactId FROM User WHERE ContactId != null)` | 1 filas |
| 165 | `SELECT COUNT(Id) n FROM Account WHERE Id IN (SELECT AccountId FROM User WHERE AccountId != null)` | 1 filas |
| 166 | `SELECT COUNT(Id) n FROM Account WHERE Id IN (SELECT AccountId FROM User WHERE AccountId != null AND IsActive = true)` | 1 filas |
| 167 | `SELECT Name FROM Account WHERE Id IN (SELECT AccountId FROM User WHERE AccountId != null) LIMIT 5` | 4 filas |
| 168 | `SELECT COUNT(Id) n FROM UserLogin WHERE IsFrozen = true` | 1 filas |
| 169 | `SELECT COUNT(Id) n FROM Sede__c WHERE Administradora__c != null` | 1 filas |
| 170 | `SELECT StatusCode s, COUNT(Id) n FROM Order GROUP BY StatusCode` | 2 filas |
| 171 | `SELECT StatusCode s, COUNT(Id) n FROM Contract GROUP BY StatusCode` | 2 filas |
| 172 | `SELECT COUNT_DISTINCT(Product2Id) n FROM OrderItem` | 1 filas |
| 173 | `SELECT COUNT_DISTINCT(Product2Id) n FROM OpportunityLineItem` | 1 filas |
| 174 | `SELECT COUNT_DISTINCT(Product2Id) n FROM Asset` | 1 filas |
| 175 | `SELECT COUNT_DISTINCT(Vacuna__c) n FROM Vacuna_Aplicada__c` | 1 filas |
| 176 | `SELECT Family f, IsActive a, COUNT(Id) n FROM Product2 GROUP BY Family, IsActive ORDER BY COUNT(Id) DESC` | 22 filas |
| 177 | `SELECT Name, IsStandard, IsActive FROM Pricebook2 WHERE IsStandard = true` | 1 filas |
| 178 | `SELECT IsClosed c, IsWon w, COUNT(Id) n FROM Opportunity GROUP BY IsClosed, IsWon` | 3 filas |
| 179 | `SELECT COUNT(Id) n FROM Case WHERE Sede__c != null` | 1 filas |
| 180 | `SELECT COUNT(Id) n FROM Case WHERE EntitlementId != null` | 1 filas |
| 181 | `SELECT COUNT(Id) n FROM AccountContactRelation WHERE IsDirect = false` | 1 filas |
| 182 | `SELECT COUNT(Id) n FROM Account WHERE Id IN (SELECT Hogar__c FROM Mascota__c)` | 1 filas |
| 183 | `SELECT COUNT(Id) n FROM Sede__c WHERE Id IN (SELECT Sede__c FROM Cita__c)` | 1 filas |
| 184 | `SELECT COUNT(Id) n FROM Sede__c WHERE Id IN (SELECT Sede__c FROM Case)` | 1 filas |
| 185 | `SELECT Codigo__c, Name, IsActive__c FROM Sede__c ORDER BY Codigo__c` | 6 filas |
| 186 | `SELECT Name, IsActive, IsDefault FROM BusinessHours` | 6 filas |
| 187 | `SELECT Status s, COUNT(Id) n FROM Entitlement GROUP BY Status` | 2 filas |
| 188 | `SELECT COUNT(Id) n FROM Account WHERE Name LIKE 'QA-%'` | 1 filas |
| 189 | `SELECT COUNT(Id) n FROM Contact WHERE IndividualId != null` | 1 filas |
| 190 | `SELECT COUNT(Id) n FROM Individual` | 1 filas |
| 191 | `SELECT COUNT(Id) n FROM ContactPointTypeConsent` | 1 filas |
| 192 | `SELECT Name FROM DataUsePurpose LIMIT 5` | 0 filas |
| 193 | `SELECT RecordType.DeveloperName rt, Status s, COUNT(Id) n FROM Case GROUP BY RecordType.DeveloperName, Status` | 5 filas |
| 194 | `SELECT Name, Status, GuestUserId FROM Site LIMIT 10` | 10 filas |
| 195 | `SELECT Name, Status FROM Network LIMIT 10` | 6 filas |
| 196 | `SELECT Name, Username, Profile.Name, UserType FROM User WHERE IsActive = false` | OK |
| 197 | `SELECT Name, ProductCode, Family, IsActive, CreatedBy.Name, CreatedDate FROM Product2 WHERE Family = 'Vacuna' OR CreatedBy.Name = 'Juan Florez'` | OK |
| 198 | `SELECT SobjectType, DeveloperName, CreatedBy.Name, CreatedDate FROM RecordType WHERE DeveloperName IN ('Hogar','Empresa','Plan_Familiar','Convenio_Empresa','Reclamo','Urgencia')` | OK |
