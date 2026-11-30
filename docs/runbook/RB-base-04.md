# Paso manual RB-base-04: usuarios de prueba, miembros de colas y grupos públicos

## Id

RB-base-04

## HU

ADR-021 y ADR-022 (perfil mínimo, visibilidad por objeto y colas), ADR-031 (cola de interesados por ciudad). Situaciones que lo piden: f1-s2, f1-s3, f1-s4, f2-s1, f2-s4 y f2-s5. Es parte de la seguridad base.

## ¿Por qué no viaja por metadata?

El tipo `Group` de la Metadata API solo guarda `doesIncludeBosses` y `name`; no trae la lista de miembros. Al desplegar un grupo público con `groupMembers` la SDO rechazó el archivo: "Element groupMembers invalid at this location in type Group". Por eso los grupos y las colas viajan por PR, pero sus miembros se agregan a mano. Los usuarios tampoco viajan por metadata, y un usuario no se borra, solo se desactiva (ver RB-base-01 y el expediente).
- [Group (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_group.htm)
- [Queue (Metadata API)](https://developer.salesforce.com/docs/atlas.en-us.api_meta.meta/api_meta/meta_queue.htm)

## Prerrequisitos

- Quien ejecuta tiene el permiso "Manage Users".
- El PR de la seguridad base ya está desplegado en la Org Base: roles, grupos públicos, colas, conjuntos de permisos y reglas de compartición.
- Para la parte B, los usuarios de prueba ya existen (Tabla 10 del Documento de Arquitectura). Se crean solo los que se van a usar.

## Org destino

Org Core (la base).

## Quién lo ejecuta

Edgar, con Joan o Duván registrando el paso.

## Pasos exactos

### 0. Usuarios de prueba (Tabla 10)

Perfil de todos: Minimum Access - Salesforce.

| Persona | Rol | Permission set o grupo | Colas |
| :--- | :--- | :--- | :--- |
| Yulieth Moreno | Equipo Chapinero | `Huellitas_Recepcion` | Cola Bogotá (por el grupo de sede) |
| Natalia Restrepo | Administradora Laureles | `Grupo_Administradora` | Cola Medellín (por el grupo de sede) |
| Sebastián Ortiz | Equipo Chapinero | `Huellitas_Veterinario` | Cola Bogotá (por el grupo de sede) |
| Daniel Gómez | Tienda | `Grupo_Tienda` | Ninguna |
| Andrés Felipe Salazar | Comercial | `Asesor_convenios` | `Cola_Convenios` |
| Asesor de planes (por definir) | Comercial | `Asesor_planes` | Cola de interesados de su ciudad |
| Luz Adriana Cárdenas | Gerencia general | `Huellitas_Gerencia` | Ninguna |
| Usuario del agente | Sin rol | `Huellitas_Agente` | Las 6 colas de sede y `Cola_Urgencias_Chapinero` |

### A. Roles dentro de los 6 grupos públicos de sede

Repetir para cada sede: Bogotá, Chía, Medellín, Envigado, Cali y Bucaramanga.

1. Setup > Quick Find "Public Groups" > Public Groups.
2. Abrir el grupo `Grupo sede <Sede>` (API `Grupo_Sede_<Sede>`) > Edit.
3. En "Search" elegir "Roles", agregar `Administradora <Sede>` y `Equipo <Sede>` (Chapinero, Chía, Laureles, Envigado, San Fernando, Cabecera) > Save.

### B. Usuarios dentro de las colas

1. Setup > Quick Find "Queues" > Queues.
2. Abrir cada cola > Edit > "Selected Members" y agregar:

| Cola | Miembros |
| :--- | :--- |
| `Cola_Urgencias_Chapinero` | Usuario del agente |
| `Cola_Interesados_Bogota_Chia` | Asesor de planes y usuario del agente |
| `Cola_Interesados_Medellin_Envigado` | Asesor de planes y usuario del agente |
| `Cola_Convenios` | Andrés Felipe Salazar (asesor de convenios) y usuario del agente |

3. Las colas de las 6 sedes (`Cola_<Sede>`) ya traen el grupo público de su sede. Solo falta agregar el usuario del agente como miembro de cada una: `Cola_Bogota`, `Cola_Chia`, `Cola_Medellin`, `Cola_Envigado`, `Cola_Cali` y `Cola_Bucaramanga` (Tabla 12).
4. `Cola_Interesados_Cali_Bucaramanga` ya trae como miembro el rol `Comercial`: no se toca.
5. Save en cada cola.

### C. Verificar Individual en Lead

1. Si no se hizo, ejecutar antes RB-base-02.
2. Object Manager > Lead > Fields: confirmar que existe `IndividualId`. Sin él, el campo `No_Contactar__c` (fórmula sobre `Individual.HasOptedOutSolicit`) no despliega.

## Resultado esperado y evidencia

- Cada grupo público de sede muestra sus dos roles.
- Cada cola muestra sus miembros según la tabla de la parte B.
- Captura de pantalla de Public Groups y de Queues en `docs/runbook/img/`.

## Cómo se verifica

Joan o Duván, con el usuario administrador: abren los 6 grupos públicos y las colas listadas. Después entran con el usuario de prueba de la recepcionista de una sede y comprueban que ve las citas de su sede, y con el de la administradora que ve los reclamos de su sede y no los de otra.

## Cómo se deshace

Quitar los miembros agregados desde las mismas pantallas (Edit > quitar > Save). Los grupos y las colas siguen existiendo, vacíos, porque viajan por metadata. Al quedar sin miembros, las reglas de compartición dejan de dar acceso a esa sede.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
