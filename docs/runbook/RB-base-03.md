# Paso manual RB-base-03: cargar las 6 sedes

## Id

RB-base-03

## HU

ADR-010 (las sedes son un objeto propio) y ADR-017 (carga de datos con Salesforce CLI y CSV). Situaciones que usan las sedes: f2-s1, f2-s2, f2-s4, f2-s5, f3-s1, f3-s2, f3-s3 y f4-s3. Es parte de `s2-base` (modelo de datos compartido).

## ¿Por qué no viaja por metadata?

Las sedes son registros (datos), no configuración. El pipeline solo despliega metadata de `force-app`; los registros de `Sede__c` se cargan en cada org. La Tabla 4 del Documento de Arquitectura las lista como datos de referencia, con `Sede__c.Codigo__c` como clave.
- [Bulk API 2.0: preparar archivos CSV](https://developer.salesforce.com/docs/atlas.en-us.api_asynch.meta/api_asynch/datafiles_prepare_csv.htm)
- [sf data upsert bulk](https://developer.salesforce.com/docs/atlas.en-us.sfdx_cli_reference.meta/sfdx_cli_reference/cli_reference_data_commands_unified.htm)

## Prerrequisitos

- El PR-B está fusionado y desplegado en la Org Core: existe el objeto `Sede__c` con sus campos.
- Quien ejecuta tiene Salesforce CLI autorizado contra la Org Core y permiso de crear y editar `Sede__c` (usuario administrador).
- El archivo `docs/runbook/datos/RB-base-03-sedes.csv` está en la versión de `main`.
- Para la fase 2 (abajo): los usuarios de las administradoras ya existen (runbook de usuarios de prueba, T9.5) y el frente 1 ya cargó el horario hábil (`BusinessHours`) de cada sede (Tabla 4).

## Org destino

Org Core (la base). El mismo paso sirve para cargar las sedes en cada SDO.

## Quién lo ejecuta

Edgar, con Joan o Duván registrando el paso.

## Datos que se cargan

| Código | Sede | Ciudad | Urgencias 24 h | Cola |
|---|---|---|---|---|
| BOG | Chapinero | Bogotá | Sí | `Cola_Bogota` |
| CHI | Chía | Chía | No | `Cola_Chia` |
| MED | Laureles | Medellín | No | `Cola_Medellin` |
| ENV | Envigado | Envigado | No | `Cola_Envigado` |
| CAL | San Fernando | Cali | No | `Cola_Cali` |
| BUC | Cabecera | Bucaramanga | No | `Cola_Bucaramanga` |

Todas abren de lunes a sábado, de 7:00 a. m. a 7:00 p. m. (HU f2-s2 y ADR-036), con capacidad simultánea 1 y activas. La capacidad, los días y el horario los ajusta después la administradora de cada sede.

**Datos ficticios:** las direcciones y los teléfonos del CSV son inventados (los teléfonos usan el prefijo de cada ciudad y `555`). Si Edgar tiene los datos definitivos, se cambian en el CSV antes de cargar.

`Cola__c` guarda el nombre de API de la cola de cada sede; los Flows lo leen para asignar citas y casos. Las colas llegan por metadata en el PR de seguridad; si se renombra una cola, hay que actualizar este campo.

## Pasos exactos

### Fase 1: cargar las sedes

1. En la carpeta del repositorio, con `main` actualizado:

   ```bash
   sf data upsert bulk --sobject Sede__c --file docs/runbook/datos/RB-base-03-sedes.csv --external-id Codigo__c --line-ending LF --target-org <alias-org-core> --wait 10
   ```

2. Confirmar que el resultado dice 6 registros procesados y 0 fallidos.

La carga es un *upsert* por `Codigo__c`: si se corre dos veces, actualiza las mismas 6 sedes y no las duplica.

### Fase 2: administradora y horario hábil (cuando existan)

1. En la Org Core, abrir cada sede (pestaña Sedes).
2. Editar y llenar:
   - `Administradora`: el usuario de la administradora de esa sede.
   - `Horario hábil`: el horario hábil de esa sede que cargó el frente 1.
3. Guardar. Repetir con las 6 sedes.

## Resultado esperado y evidencia

En la Org Core hay exactamente 6 registros de `Sede__c`, con los códigos BOG, CHI, MED, ENV, CAL y BUC, y solo Chapinero con urgencias 24 horas. Evidencia: la salida de la consulta de verificación, en el registro del PR o en `docs/runbook/img/`.

## Cómo se verifica

Joan o Duván ejecutan:

```bash
sf data query --query "SELECT Codigo__c, Name, Ciudad__c, Urgencias_24h__c, Cola__c, IsActive__c FROM Sede__c ORDER BY Codigo__c" --target-org <alias-org-core>
```

Deben salir 6 filas con los datos de la tabla de arriba. Después de la fase 2, la misma consulta con `Administradora__r.Name` y `Horario_Habil__r.Name` muestra los dos campos llenos.

## Cómo se deshace

- **Si todavía no hay citas, vacunas ni casos de esas sedes:** borrar las 6 sedes desde la pestaña Sedes o con Data Loader, buscándolas por `Codigo__c`.
- **Si ya hay registros que las usan:** Salesforce no deja borrarlas (las citas y los casos lo impiden). Se desactivan desmarcando `Activa` en cada sede.

## Estado y fecha

- [ ] Pendiente
- [ ] Fase 1 ejecutada: AAAA-MM-DD, [nombre]
- [ ] Fase 2 ejecutada: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
