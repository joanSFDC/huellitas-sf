# Scripts de limpieza y semilla para las SDO de Huellitas

Tres scripts de Node.js (ESM, sin dependencias) que usan la Salesforce CLI (`sf`):

| Script | Qué hace |
|---|---|
| `limpiar-plantilla-sdo.mjs` | Borra datos de plantilla y de prueba propios de la org (nunca datos de Huellitas), y desactiva usuarios de plantilla. |
| `cargar-semilla.mjs` | Inserta la semilla CRM de F4 (sedes, catálogo, planes, umbral, hogares, mascotas, cita, consentimientos). Idempotente. |
| `limpiar-semilla.mjs` | Borra solo lo que creó `cargar-semilla.mjs` (marca `QA-semilla-huellitas`). |

## Antes de empezar

1. Tener la CLI de `sf` autenticada contra la org: `sf org display --target-org <alias>`.
2. Node.js 24 o superior (`node --version`).
3. El usuario de la CLI debe tener **Modify All Data**. Si no, el script aborta.
4. Actualizar `main` y desplegar el repo antes de cargar la semilla. `cargar-semilla.mjs` revisa que los campos existan y avisa si el repo local está atrás de `origin/main`.

## Modo de uso

Todos los scripts **simulan por defecto**: leen la org y dicen qué harían, sin escribir nada. Para escribir hay que pasar `--ejecutar`.

```bash
# 1. Simular (siempre primero)
node scripts/sdo/limpiar-plantilla-sdo.mjs --org sdo-f4
node scripts/sdo/cargar-semilla.mjs --org sdo-f4
node scripts/sdo/limpiar-semilla.mjs --org sdo-f4

# 2. Ejecutar de verdad (solo tras revisar la simulación)
node scripts/sdo/limpiar-plantilla-sdo.mjs --org sdo-f4 --ejecutar
node scripts/sdo/cargar-semilla.mjs --org sdo-f4 --ejecutar
```

### Banderas

| Bandera | Aplica a | Efecto |
|---|---|---|
| `--org <alias>` | todos | Obligatorio. Nunca se usa el target-org por defecto. |
| `--ejecutar` | todos | Escribe en la org. Sin esta bandera solo simula. |
| `--solo <Paso,Paso>` | todos | Ejecuta solo esos pasos (los nombres aparecen en el log, p. ej. `--solo UsuariosInternos`). |
| `--omitir-usuarios` | limpiar-plantilla | No desactiva ningún usuario. |
| `--excluir-usuarios <a,b>` | limpiar-plantilla | Usernames que nunca se tocan. |
| `--creado-antes-de AAAA-MM-DD` | limpiar-plantilla | Limita la limpieza a registros creados antes de esa fecha. |
| `--conservar-umbral` | limpiar-semilla | No borra `Umbral_Nivel__c`. |
| `--incluir-sedes` | limpiar-semilla | También borra las sedes de la semilla. |
| `--incluir-propositos` | limpiar-semilla | También borra `DataUsePurpose`. |
| `--ayuda` | todos | Muestra la ayuda. |

## Qué está protegido

- **Usuarios: nunca se borran.** Solo se desactivan (`IsActive = false`) y únicamente si cumplen **todas** las condiciones: tipo `Standard`, `PowerPartner` o `PowerCustomerSuccess`; perfil de plantilla (`SDO-*`, `Standard User`); sin Modify All Data; sin inicio de sesión; sin dominio de Huellitas; sin permission set ni grupo de Huellitas; no es administradora de sede ni veterinario de una cita; no está en `--excluir-usuarios`. Un test verifica que el código no tiene ninguna ruta de borrado sobre `User`.
- **Administradores** (`System Administrator`, Modify All Data): nunca se desactivan.
- **Usuario de la CLI** y **usuarios del equipo** (`@huellitas.com`): nunca se tocan.
- **Tipo de org:** solo `Developer Edition` o `Enterprise Edition` (ver `config/proteccion.json`). Cualquier otro tipo aborta antes de escribir.
- **Orden de borrado:** hijos antes que padres (Task, Event, Order, Opportunity, Case, Asset, Lead, PricebookEntry, Product2, Contact, Account). Las órdenes `Activated` pasan a `Canceled` antes de borrarse (en la org no se pueden pasar a `Draft` desde `Activated`; confirmado en la UI).
- **Objetos propios** (`Mascota__c`, `Cita__c`, `Vacuna_Aplicada__c`, `Sede__c`, `Umbral_Nivel__c`, `Pregunta_Preconsulta__c`) y objetos fuera de alcance (`Contract`, `Campaign`, etc.) solo se reportan como `[OMITIR]`.
- **Cuentas con contrato** no se borran.

## Cómo leer el log

Cada ejecución escribe un log en `scripts/sdo/logs/<script>-<alias>-<fecha>.log` (carpeta ignorada por git) y también lo muestra en consola. Las etiquetas:

| Etiqueta | Significado |
|---|---|
| `[SIMULACIÓN] [BORRAR]` / `[CREAR]` / `[ACTUALIZAR]` | Lo que se haría. Sin `--ejecutar` no se toca la org. |
| `[BORRAR]` / `[CREAR]` / `[ACTUALIZAR]` | Lo que se hizo (con `--ejecutar`). Incluye el Id. |
| `[EXISTE]` | El registro de la semilla ya existía; no se insertó de nuevo. |
| `[OMITIR]` | Protegido o fuera de alcance, con el motivo. |
| `[SIN-DATOS]` | No había nada que borrar en ese paso. No es un error. |
| `[BLOQUEADO]` | La org rechazó la operación (regla, validación o permiso). Se explica en lenguaje claro. |
| `[ADVERTENCIA]` | Algo a revisar (repo atrás de `origin/main`, umbral supuesto, etc.). |
| `[ERROR]` | El script no puede seguir. No se escribió nada de ese paso. |

Al final hay una tabla `=== RESUMEN ===` por objeto: encontrados, borrados, creados, actualizados, ya existían, omitidos y bloqueados.

## Datos de la semilla

- `datos/semilla.json` es el manifiesto: sedes (de `docs/runbook/RB-base-03-sedes.csv`), catálogo (de `docs/runbook/datos/huellitas-tienda-online.csv`), planes, bulto de canje, umbral, hogares, mascotas, cita y consentimientos.
- Cada registro lleva la marca `QA-semilla-huellitas` en `Description`/`Notas__c`/`CaptureSource`, y las cuentas y mascotas llevan prefijo `QA-` en el nombre. `limpiar-semilla.mjs` solo borra registros con la marca (verificada en el código, no en SOQL, porque `Description` de Account/Contact/Lead es texto largo y no se puede filtrar en una consulta).
- Los scripts **no leen el CSV en tiempo de ejecución**: los valores ya están en `semilla.json`.

## Valores de la semilla (aprobados)

Estos valores están aprobados para la prueba y viven en `datos/semilla.json`:

- `Umbral_Nivel__c` (UNICO): umbrales Plata 30 / Oro 60 y descuentos 5 / 10 / 15 %.
- Cita atendida: `Valor_Cobrado__c` = 80000 (valor de prueba).
- `Asset` del plan: `Status` = `Installed`.
- Canal de consentimiento `CaptureContactPointType` = `Phone`. El picklist de la org no tiene `WhatsApp`; los valores válidos son Email, Phone, Web, Social, MailingAddress, InPerson y Video.
- Bulto de canje `CANJE-BULTO` (200 puntos, precio 0).
- Moneda `COP` (`moneda` en el manifiesto). Se envía como `CurrencyIsoCode` a `PricebookEntry`, `Asset` y `Cita__c` solo si la org es multimoneda. `Product2` no tiene moneda. Si la moneda no está activa en la org, el script aborta antes de escribir.
- Fechas del plan `QA-Plan Completo Mishi`: `PurchaseDate` 2026-04-01 y `UsageEndDate` 2027-04-01 (`fechaCompra` y `fechaFin` en el manifiesto).
- `reutilizarExistente`: SKUs que la semilla reutiliza si ya existen en la org sin marca (hoy `CON-SEN-7`, el producto provisional de Juan Diego). No se renombran ni se modifican; el log lo marca como `(reutilizado)`. Cualquier otro SKU sigue exigiendo la marca.
- Los hogares de la semilla usan los nombres del juego de Juandi (`QA-Hogar Méndez`, `QA-Hogar Pérez (Esteban)`, `QA-Hogar Pérez (Adriana)`), y sus mascotas se llaman `Mishi`, `Tomate`, `Thor` y `Rex`. La carga los reconoce y los deja como `[EXISTE]`.

### Hogares del CSV de la tienda online

Además de los 3 hogares de Juandi, `semilla.json` trae un hogar por cada persona del CSV de la tienda (`docs/runbook/datos/huellitas-tienda-online.csv`) que no existe en la org. Las variantes del mismo cliente (mayúsculas, "Vale", "Caro", otro formato de teléfono) se resuelven a una sola persona.

- **Marcela y Fabián Giraldo** comparten el hogar `QA-Hogar Giraldo` (2 contactos y la mascota `Boby`). Su teléfono es el mismo, pero no son la misma persona: la regla 2 de Data 360 no debe unirlos porque el nombre difiere.
- **Julián Cárdenas** tiene dos celulares en el CSV. `MobilePhone` = `+573209934410` (el más reciente) y `OtherPhone` = `+573125508871` (el anterior).
- **Adriana Pérez (Cali)** es otra persona, tocaya de la de Medellín. Hogar `QA-Hogar Pérez (Adriana Cali)`.
- Los puntos de muestra (`Puntos_Muestra__c`) de cada titular son al menos `FLOOR(suma de Valor_Cobrado__c de sus citas / 10000)`, más un extra fijo. Las citas, los planes y los extras se generaron una sola vez con semilla fija y quedaron escritos en el manifiesto, así que la carga es repetible.

Conteos esperados en la org (incluye los 3 hogares de Juandi):

| Objeto | Total en la semilla | De ellos, nuevos del CSV |
|---|---|---|
| Account (hogares) | 17 | 14 |
| Contact | 18 | 15 |
| Individual | 18 | 15 |
| Mascota__c | 19 | 15 |
| Asset (planes) | 7 | 6 |
| Cita__c (atendidas) | 13 | 12 |

Puntos esperados por persona para contrastar con el Calculated Insight después de cargar el CSV. Puntos = `FLOOR((compras del CSV + citas atendidas + plan) / 10000)`. El plan se muestra como `Valor_Mensual__c`; **confirmar con Juandi si el insight suma un solo pago o varios**.

| Hogar | Persona (contacto) | Mascota(s) | Compras CSV (COP) | Puntos CSV | Citas atendidas (COP) | Plan (COP/mes) | Puntos de muestra |
|---|---|---|---|---|---|---|---|
| QA-Hogar Giraldo | Marcela Giraldo | Boby | 369.700 | 36 | 90.000 | 49.900 | 12 |
| QA-Hogar Giraldo | Fabián Giraldo | | 129.900 | 12 | | | 2 |
| QA-Hogar Londoño | Diego Londoño | Mora | 284.800 | 28 | 150.000 | 89.900 | 20 |
| QA-Hogar Barrera | Óscar Barrera | Zeus | 112.800 | 11 | 270.000 | 0 | 36 |
| QA-Hogar Mejía | Liliana Mejía | Sasha, Toby | 238.600 | 23 | 0 | 119.900 | 0 |
| QA-Hogar Acosta | Paola Acosta | Tigre | 219.800 | 21 | 70.000 | 0 | 14 |
| QA-Hogar Cárdenas | Julián Cárdenas | Mojito | 50.800 | 5 | 0 | 0 | 1 |
| QA-Hogar Quintero | Sebastián Quintero | Pepa | 158.600 | 15 | 140.000 | 49.900 | 20 |
| QA-Hogar Ospina | Valentina Ospina | Canela | 509.600 | 50 | 90.000 | 89.900 | 9 |
| QA-Hogar Salazar | Héctor Salazar | Tango | 269.700 | 26 | 0 | 0 | 6 |
| QA-Hogar Patiño | Lucía Patiño | Cleo | 279.700 | 27 | 60.000 | 0 | 13 |
| QA-Hogar Rojas | Daniela Rojas | Chispa | 164.700 | 16 | 170.000 | 0 | 24 |
| QA-Hogar Torres | Iván Torres | Pirata | 74.700 | 7 | 0 | 119.900 | 6 |
| QA-Hogar Restrepo | Natalia Restrepo | Duque | 399.500 | 39 | 60.000 | 0 | 8 |
| QA-Hogar Pérez (Adriana Cali) | Adriana Pérez | Oreo | 38.900 | 3 | 0 | 0 | 2 |

Los puntos de muestra son datos de prueba de la semilla; no salen del CSV. Las compras del CSV de Carolina, Esteban y Adriana Medellín no están en esta tabla porque sus hogares ya existían.
- Tipos de org permitidos: `Developer Edition` y `Enterprise Edition` (ver `config/proteccion.json`).

## Tests

```bash
node --test scripts/sdo/test/unitarias.test.mjs scripts/sdo/test/integracion.test.mjs
```

- `unitarias.test.mjs`: reglas de usuarios, argumentos, CSV, formato de valores y la regla de no borrar `User`.
- `integracion.test.mjs`: ejecuta los scripts reales contra un `sf` falso (`test/fixtures/sf-falso.mjs`). Verifica simulación sin escrituras, idempotencia de la semilla (segunda corrida sin `CREAR`), desactivación de un solo usuario y limpieza solo de la semilla. No toca ninguna org.

## Excepciones abiertas en sdo-f4 (9 dic 2026)

La limpieza de sdo-f4 **no quedó completa**. Estas excepciones están aceptadas por el equipo:

- **52 órdenes en `Activated` se conservan.** En la org no se pueden pasar a `Draft` ni a `Canceled` por API: el campo rechaza el valor o lo ignora. En la UI solo admiten Pendiente, Entregado, Cancelado o Activated. Por eso no se pueden borrar, y dejan vivos 43 productos, 68 entradas de lista de precios y 8 cuentas que dependen de ellas. Los contratos asociados están fuera de alcance del plan.
- **11 contactos** siguen ligados a usuarios portal desactivados; Salesforce no permite borrarlos.
- **Hogares de Juan Enrique** (`QA-Hogar Méndez`, `QA-Hogar Pérez (Esteban)`, `QA-Hogar Pérez (Adriana)`) se conservan. Como llevan el prefijo `QA-`, la limpieza los protege.
- **`CON-SEN-7` duplicado:** existe un producto `Concentrado Senior 7+ (PROVISIONAL)` creado por Juan Diego Velásquez con el mismo `ProductCode` que la semilla. La búsqueda de la semilla ahora exige la marca `QA-semilla-huellitas` en la descripción, así que la semilla crea su propio producto y no toca el de Juan Diego.

Requisito de permisos: el usuario de la CLI necesita `Huellitas_Administradora`, `Huellitas_Gerencia` y Modify All Data. Sin el tipo de registro `Hogar` de Account (vía `Huellitas_Gerencia`), los hogares, mascotas, asset, cita y consentimientos se omiten.