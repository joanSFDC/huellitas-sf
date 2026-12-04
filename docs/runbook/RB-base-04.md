# Paso manual RB-base-04: usuarios de prueba, permisos asignados, miembros de colas y grupos públicos

## Id

RB-base-04

## HU

ADR-021 y ADR-022 (perfil mínimo, visibilidad por objeto y colas), ADR-031 (cola de interesados por ciudad). Situaciones que lo piden: f1-s2, f1-s3, f1-s4, f2-s1, f2-s4 y f2-s5. Es parte de la seguridad base.

## ¿Por qué no viaja por metadata?

El tipo `Group` de la Metadata API solo guarda `doesIncludeBosses` y `name`; no trae la lista de miembros. Al desplegar un grupo público con `groupMembers` la SDO rechazó el archivo: "Element groupMembers invalid at this location in type Group". Por eso los grupos y las colas viajan por PR, pero sus miembros se agregan a mano.

Los usuarios, su rol y la asignación de permission sets son datos de la org, no metadata: el PR trae los permission sets y los roles, pero no a quién se le asignan. Un usuario no se borra, solo se desactiva (ver RB-base-01 y el expediente). Este es el único runbook donde se crean los usuarios de prueba.
- [Group (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_group.htm)
- [Queue (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_queue.htm)

## Prerrequisitos

- Quien ejecuta tiene el permiso "Manage Users".
- El PR de la seguridad base ya está desplegado en la Org Base: roles, grupos públicos, colas, conjuntos de permisos, grupos de conjuntos y reglas de compartición.
- RB-base-01 y RB-base-02 ejecutados.
- Hay 7 licencias "Salesforce" libres, una por usuario de prueba de la parte A.
- El usuario del agente no se crea aquí: lo crea Agentforce con el perfil y la licencia que pida (ADR-024, por confirmar en la org). Si todavía no existe, se saltan los pasos que lo mencionan y se repiten cuando exista.

## Org destino

Org Core (la base).

## Quién lo ejecuta

Edgar, con Joan o Duván registrando el paso.

## Pasos exactos

### A. Crear los usuarios de prueba (Tabla 10)

Repetir para cada fila de la tabla:

1. Setup > Quick Find "Users" > Users > New User.
2. Llenar los campos fijos, iguales para todos:

| Campo | Valor |
| :--- | :--- |
| Email | El de quien ejecuta (Edgar), para que le lleguen los correos de activación |
| User License | `Salesforce` |
| Profile | `Minimum Access - Salesforce` |
| Time Zone | `(GMT-05:00) Colombia Time (America/Bogota)` |
| Locale | `Spanish (Colombia)` |
| Language | `Spanish` |

3. Llenar los campos propios de cada persona:

| Persona | First Name y Last Name | Username | Alias | Role |
| :--- | :--- | :--- | :--- | :--- |
| Yulieth Moreno | Yulieth, Moreno | `yulieth.moreno@huellitas-core.test` | `ymoreno` | Equipo Chapinero |
| Natalia Restrepo | Natalia, Restrepo | `natalia.restrepo@huellitas-core.test` | `nrestrep` | Administradora Laureles |
| Sebastián Ortiz | Sebastián, Ortiz | `sebastian.ortiz@huellitas-core.test` | `sortiz` | Equipo Chapinero |
| Daniel Gómez | Daniel, Gómez | `daniel.gomez@huellitas-core.test` | `dgomez` | Tienda |
| Andrés Felipe Salazar | Andrés Felipe, Salazar | `andres.salazar@huellitas-core.test` | `asalazar` | Comercial |
| Asesor Planes (persona por definir) | Asesor, Planes | `asesor.planes@huellitas-core.test` | `aplanes` | Comercial |
| Luz Adriana Cárdenas | Luz Adriana, Cárdenas | `luz.cardenas@huellitas-core.test` | `lcardena` | Gerencia general |

4. Marcar "Generate new password and notify user immediately" > Save.
5. Si Salesforce responde que el username ya existe en otra org, agregar un sufijo (por ejemplo `.hc1`) y anotarlo en el estado.

### B. Asignar a cada usuario su permission set o grupo

1. Para un permission set: Setup > Users > abrir el usuario > "Permission Set Assignments" > Edit Assignments > agregar el conjunto > Save.
2. Para un grupo de permission sets: en el mismo usuario > "Permission Set Group Assignments" > Edit Assignments > agregar el grupo > Save.
3. Asignar según esta tabla:

| Usuario | Se asigna | Tipo |
| :--- | :--- | :--- |
| Yulieth Moreno | `Huellitas_Recepcion` | Permission set |
| Natalia Restrepo | `Grupo_Administradora` | Grupo de permission sets |
| Sebastián Ortiz | `Huellitas_Veterinario` | Permission set |
| Daniel Gómez | `Grupo_Tienda` | Grupo de permission sets |
| Andrés Felipe Salazar | `Asesor_convenios` | Permission set |
| Asesor Planes | `Asesor_planes` | Permission set |
| Luz Adriana Cárdenas | `Huellitas_Gerencia` | Permission set |
| Usuario del agente (si ya existe) | `Huellitas_Agente` | Permission set |

### C. Roles dentro de los 6 grupos públicos de sede

Repetir para cada sede: Bogotá, Chía, Medellín, Envigado, Cali y Bucaramanga.

1. Setup > Quick Find "Public Groups" > Public Groups.
2. Abrir el grupo `Grupo sede <Sede>` (API `Grupo_Sede_<Sede>`) > Edit.
3. En "Search" elegir "Roles", agregar `Administradora <Sede>` y `Equipo <Sede>` (Chapinero, Chía, Laureles, Envigado, San Fernando, Cabecera) > Save.

### D. Usuarios dentro de las colas

1. Setup > Quick Find "Queues" > Queues.
2. Abrir cada cola > Edit > "Selected Members" y agregar:

| Cola | Miembros |
| :--- | :--- |
| `Cola_Urgencias_Chapinero` | Usuario del agente |
| `Cola_Interesados_Bogota_Chia` | `asesor.planes@huellitas-core.test` y usuario del agente |
| `Cola_Interesados_Medellin_Envigado` | `asesor.planes@huellitas-core.test` y usuario del agente |
| `Cola_Convenios` | `andres.salazar@huellitas-core.test` y usuario del agente |

3. Las colas de las 6 sedes (`Cola_<Sede>`) ya traen el grupo público de su sede. Solo falta agregar el usuario del agente como miembro de cada una: `Cola_Bogota`, `Cola_Chia`, `Cola_Medellin`, `Cola_Envigado`, `Cola_Cali` y `Cola_Bucaramanga` (Tabla 12).
4. `Cola_Interesados_Cali_Bucaramanga` ya trae como miembro el rol `Comercial`: no se toca.
5. Save en cada cola.

## Resultado esperado y evidencia

- Existen 7 usuarios activos, cada uno con su rol y su permission set o grupo asignado.
- Cada grupo público de sede muestra sus dos roles.
- Cada cola muestra sus miembros según la tabla de la parte D.
- Capturas de la lista de usuarios, de Public Groups y de Queues en `docs/runbook/img/`.

## Cómo se verifica

Joan o Duván, con el usuario administrador, abren la lista de usuarios, los 6 grupos públicos y las colas listadas. Después entran con "Login As" a cada usuario y comprueban:
- Yulieth ve las citas de Chapinero y no las de Laureles.
- Natalia ve los reclamos de Laureles, edita el horario de su sede y no el de otra.
- Daniel no ve citas.

## Cómo se deshace

Quitar las asignaciones de permission sets y los miembros agregados desde las mismas pantallas (Edit > quitar > Save). Desactivar los usuarios de prueba desmarcando "Active", porque un usuario no se borra. Los grupos y las colas siguen existiendo, vacíos, porque viajan por metadata. Al quedar sin miembros, las reglas de compartición dejan de dar acceso a esa sede.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
