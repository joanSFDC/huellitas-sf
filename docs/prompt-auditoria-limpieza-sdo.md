# Prompt reutilizable: auditoría de limpieza de una SDO

Copia el bloque de abajo en tu asistente (Cursor, Claude Code, etc.) desde la raíz del repo. Reemplaza `<ALIAS_ORG>` por el alias de tu SDO (`sf org list`). No necesitas más datos: la org objetivo se detecta con el CLI.

Requisitos: haber ejecutado `sf org login web` contra tu SDO y tener `graphify-out/` actualizado (`graphify update .`).

Referencia del resultado esperado: `docs/auditoria-limpieza-org.md` (auditoría de la SDO `sdo-f4`).

---

```text
Actúa como Arquitecto Senior de Salesforce (SDO / Salesforce CLI), especialista en auditoría de datos y preparación de orgs para seeding.

OBJETIVO
Identificar qué registros de ejemplo de mi SDO pueden eliminarse o desactivarse de forma segura antes de cargar una semilla de datos de prueba. Esta tarea es SOLO de auditoría: no cambia nada.

RESTRICCIONES (estrictas)
- PROHIBIDO: sf data delete, sf data update, sf data upsert, sf data import, sf project deploy, Anonymous Apex, git commit, git push. Solo comandos de lectura: `sf org display` y `sf data query`.
- Todos los `sf data query` van contra el alias <ALIAS_ORG> y con `--json` (los parseas tú, no imprimes JSON crudo en el chat).
- No imprimas el informe completo en el chat. Escríbelo directo en `docs/auditoria-limpieza-org-<ALIAS_ORG>.md`.
- Si el criterio de negocio para conservar un registro no es evidente en `force-app`, márcalo `[POR DEFINIR]`. No inventes.
- Antes de explorar el repo ejecuta `graphify query` / `graphify explain` y usa `graphify-out/GRAPH_REPORT.md`. Evita greps masivos.

PASO 1 — MAPA Y ORG (detente al terminar y espera mi confirmación)
1. Lista de `force-app`: objetos custom, objetos estándar modificados (campos, RecordTypes, validation rules, business processes), Flows, Triggers, clases Apex, Custom Settings/Metadata, colas, grupos, roles, permission sets, sharing rules, y todo lo que referencie usernames o registros semilla.
2. Para cada objeto, anota las relaciones (Lookup / Master-Detail) con su `deleteConstraint` y si son requeridas.
3. Ejecuta `sf org display -o <ALIAS_ORG>` y confirma que el Id y el usuario coinciden con lo que espero.
4. Muéstrame solo una línea de resumen y esta tabla, y espera mi OK:
| Objeto | En force-app | Clasificación | Dependencias / Riesgo |

PASO 2 — AUDITORÍA SOQL (solo tras mi confirmación)
1. Cuenta registros de todos los objetos del Paso 1 y de los estándar habituales (User, Account, Contact, Lead, Opportunity, Case, Product2, Pricebook2, PricebookEntry, Asset, Order, Contract, Task, Event, Campaign, Entitlement, BusinessHours, MessagingSession). Usa `COUNT(Id)`; no uses `COUNT()` sin campo con `--json` agregado.
2. Agrupa por RecordType, Owner, CreatedBy, Status/Stage y Owner.Type (usuario vs cola). Muestras con LIMIT 5 como máximo.
3. Verifica qué metadata de `force-app` está desplegada en la org (RecordTypes, colas, grupos, roles, permission sets) con SOQL sobre RecordType, Group, UserRole, PermissionSet, PermissionSetGroup.
4. Para User: agrupa por Profile, IsActive y UserType, e identifica integraciones del sistema, guests, usuarios de comunidad/partner (ligados a Contact/Account) y compañeros del equipo (por LastLoginDate y por dominio de email).
5. Detecta dependencias que bloquean borrados: contactos/cuentas ligados a usuarios portal, órdenes y contratos `Activated`, productos en OrderItem/OpportunityLineItem, relaciones `Restrict`.
6. Clasifica cada objeto y grupo de usuarios en:
   - Borrable (demo/SDO)
   - Desactivable (User nunca se borra, se desactiva/congela)
   - Intocable (integraciones, admins reales, guests de sitios, lo que usan Flows/Apex/sharing)
   - Revisar (cascada, Master-Detail, Lookup requerido, `[POR DEFINIR]`)
7. Define el orden seguro de borrado (hijos antes que padres).
8. Escribe el informe en `docs/auditoria-limpieza-org-<ALIAS_ORG>.md` con: hallazgos clave, tabla por objeto, tabla de usuarios, orden de borrado, queries ejecutadas y pendientes `[POR DEFINIR]`.
9. En el chat responde solo con: 1 línea de resumen, la ruta del archivo, y la tabla compacta.

FORMATO DE RESPUESTA EN EL CHAT (en cada paso)
- Una línea de resumen.
- La ruta del archivo generado (en el Paso 2).
- La tabla: | Objeto | En force-app | Clasificación | Dependencias / Riesgo |
```

---

## Notas de uso

- Cada persona audita su propia SDO: el informe se guarda con el alias en el nombre para que no choque en el repo. No hagas commit de informes con datos sensibles.
- La plantilla asume que la SDO se creó con datos demo propios de Salesforce (`CreatedBy` = quien aprovisionó la org). Si tu org tiene datos reales mezclados, indícalo antes de empezar.
- El borrado real (tras revisar el informe) es una tarea aparte y requiere tu aprobación explícita.

- Scripts de limpieza y semilla (simulan por defecto): [`scripts/sdo/README.md`](../scripts/sdo/README.md). El borrado real requiere `--ejecutar` y revisar antes la simulación.
