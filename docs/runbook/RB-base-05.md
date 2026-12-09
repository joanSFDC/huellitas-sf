# Paso manual RB-base-05: activar los Flows globales de identidad (celular y hogares)

## Id

RB-base-05. Va en la serie `RB-base-0x` porque los dos Flows son globales: los usan los tres frentes. Si Joan o Duván asignan otra numeración, solo cambia el nombre del archivo.

## HU

Sin HU propia: es una pieza compartida que piden f1-s2, f2-s1, f2-s2, f3-s2 y las demás situaciones donde el agente debe saber quién escribe. Decisiones de arquitectura que lo sustentan: ADR-026 (el cliente se identifica por su celular normalizado), ADR-013 y ADR-025 (un agente global con un subagente por frente) y la regla de hogar (una mascota o una cita es de la persona si su hogar está entre los hogares de su contacto).

Los Flows viajan en el PR `[global] Identificar a la persona: buscar por celular y listar sus hogares`. Este paso solo los activa.

## ¿Por qué no viaja por metadata?

Los dos Flows sí se despliegan por metadata, pero deben llegar inactivos (`<status>Draft</status>` en el XML) para que nadie ejecute un Flow a medias en la Org Core. Activarlos es un paso manual: el pipeline no lo hace. Además, un Flow solo puede ser acción de Agentforce o subflujo estable de otro frente cuando está activo.
- [Flow (Metadata API): campo `status`](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_visual_workflow.htm)

## Prerrequisitos

- Quien ejecuta tiene el permiso "Manage Flow".
- El PR `[global] Identificar a la persona: buscar por celular y listar sus hogares` está fusionado y desplegado en la Org Core. Llegan los 2 Flows (inactivos).
- Existe el objeto `MessagingEndUser` (Messaging habilitado en la Org Core). `Contacto_BuscarPorCelular` lo lee; si el objeto no existe, el despliegue falla.
- Está activa la opción "Contactos en varias cuentas" (Setup, "Account Settings", "Allow users to relate a contact to multiple accounts"). `Hogar_ListarPorContacto` lee `AccountContactRelation`.
- Existe el tipo de registro `Hogar` de `Account` (nombre de API `Hogar`). El Flow lo busca por ese nombre, sin Id fijo.
- Las reglas de validación `Celular_formato_colombia` (sobre `MobilePhone`) y `Otro_celular_formato_colombia` (sobre `OtherPhone`) de `Contact` están desplegadas: el Flow normaliza el celular a ese formato (`+57` y diez dígitos) y compara con los dos campos. La segunda regla viaja en el mismo PR. Los contactos que se carguen deben traer `MobilePhone` y `OtherPhone` ya normalizados; un `OtherPhone` con otro formato se rechaza al guardar.
- El usuario con el que corren los Flows (el del agente, o el que los llame desde otro Flow) puede leer `Contact`, `MessagingEndUser`, `Account` y `AccountContactRelation`. Sin eso, los Flows fallan en sus consultas y devuelven el mensaje de falla técnica. Se confirma con el agente real en el primer Preview, porque la prueba con Apex corre como administrador y no lo demuestra.

Supuestos de diseño que los Flows no cambian solos:
- Solo celulares colombianos: `3` y nueve dígitos, `57` y diez dígitos, o `+57` y diez dígitos. Cualquier otro formato da `formato_invalido`.
- `Contacto_BuscarPorCelular` busca solo en `Contact` (no en `Lead`). Para un prospecto nuevo devuelve `no_encontrado`.
- Busca primero en `MobilePhone` (el principal) y, solo si nadie tiene ese número allí, en `OtherPhone`. Si el número coincide con un contacto por `MobilePhone` y con otro por `OtherPhone`, gana el de `MobilePhone`. Con dos o más contactos con el mismo número en el mismo campo, devuelve `varios`.
- El celular identifica pero no autentica (S-2 de f2-s2): para cambiar datos, el frente que llama debe pedir además una confirmación o el código por correo.

## Org destino

Org Core (la base). En la SDO `sdo-f2` ya están probados.

## Quién lo ejecuta

Joan o Duván, en la Org Core, justo después de que el release del PR esté desplegado (`CONTRIBUTING.md` §6, regla 5). Quien lo ejecute anota su nombre y la fecha en "Estado y fecha".

## Qué se activa

Orden libre: los dos Flows no se llaman entre sí.

| Orden | Flow (nombre de API) | Lo llama |
|---|---|---|
| 1 | `Hogar_ListarPorContacto` | el agente global y los Flows de los frentes (por ejemplo `Cita_Cancelar` y `Cita_Mover` en f2-s2) |
| 2 | `Contacto_BuscarPorCelular` | el agente global y los Flows de los frentes |

## Pasos exactos

1. Setup > Quick Find "Flows" > Flows.
2. Para cada Flow de la tabla: abrir el Flow, elegir su versión más reciente y hacer clic en "Activate".
3. Confirmar que en la lista cada Flow aparece con estado "Active". Antes de activarlos aparecen como "Inactive": es como Salesforce muestra el estado `Draft` del XML.

## Resultado esperado y evidencia

Los 2 Flows activos. Evidencia: captura de la lista de Flows y salida de la consulta de verificación, adjuntas en el registro del PR, como en RB-base-03.

## Cómo se verifica

Joan o Duván, con el usuario administrador:

```bash
sf data query --use-tooling-api --query "SELECT Definition.DeveloperName, VersionNumber, Status FROM Flow WHERE Definition.DeveloperName IN ('Hogar_ListarPorContacto','Contacto_BuscarPorCelular') ORDER BY Definition.DeveloperName, VersionNumber" --target-org <alias-org-core>
```

Cada uno de los 2 Flows debe tener una versión con `Status` = `Active`. Las demás versiones pueden salir como `Obsolete` o `Draft`: es normal y no cuenta.

Prueba funcional rápida (no necesita datos de prueba en la Org Core), con "Debug" en Flow Builder y "Run flow in rollback mode":
- `Contacto_BuscarPorCelular` con `celular` = `12345`: `motivo` = `formato_invalido`, `cantidad` = 0 y `contactoId` vacío.
- `Contacto_BuscarPorCelular` con `celular` = `300 000 0000` (un número que no sea de nadie): `motivo` = `no_encontrado`, `cantidad` = 0.
- `Contacto_BuscarPorCelular` con el celular de un contacto real que tenga `MobilePhone`: `motivo` = `encontrado` y `contactoId` lleno. Si algún contacto tiene `OtherPhone`, con ese número también debe salir `encontrado`.
- `Hogar_ListarPorContacto` con `contactoId` de cualquier contacto que tenga hogar: `cantidad` = 1 o más y `hogarIds` con el Id del hogar. Con un Id que no existe: `cantidad` = 0 y mensaje.

## Cómo se deshace

Se desactivan los dos Flows: abrir cada uno y hacer clic en "Deactivate". No se borra nada. Mientras estén inactivos, el agente y los demás Flows que los usen no pueden identificar a la persona ni listar sus hogares.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
