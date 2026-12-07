# ADR - F2 SERVICE

Equipo: Tatiana Hernández Luna - John Alejandro Pastor

ADR del frente 2 del registro de decisiones de arquitectura de Huellitas (ADR-000 a ADR-049). Los ADR-006, 024, 027, 037, 038 y 039 están ajustados al ADR-027 (Task y aviso, sin Omni-Channel) y a las HU de f2. Última actualización: 2026-11-30.

Este archivo reúne los ADR que me corresponden del registro de decisiones de Huellitas. Cada ADR tiene las secciones Contexto, Decisión, Alternativas consideradas, Trade-offs y Consecuencias.

## Índice

| ADR | Decisión | Estado |
|---|---|---|
| [ADR-005](#adr-005) | La cita es un objeto propio y las franjas libres se calculan | Propuesto |
| [ADR-006](#adr-006) | Los reclamos y las urgencias son `Case` | Propuesto |
| [ADR-010](#adr-010) | Las sedes son un objeto propio y no se asignan a la mascota | Propuesto |
| [ADR-014](#adr-014) | Las preguntas frecuentes se responden con Knowledge | Propuesto |
| [ADR-021](#adr-021) | Perfil de acceso mínimo y un conjunto de permisos por persona | Propuesto |
| [ADR-022](#adr-022) | Visibilidad por objeto y registros propiedad de colas | Propuesto |
| [ADR-024](#adr-024) | El usuario del agente tiene permisos mínimos y no borra | Propuesto |
| [ADR-027](#adr-027) | El paso a una persona se hace con un pendiente y un aviso, sin Omni-Channel | Propuesto |
| [ADR-029](#adr-029) | La marca del Site y del chat se aplica sin código | Propuesto |
| [ADR-036](#adr-036) | f2-s1: agendar crea la cita solo cuando la clienta elige la franja | Propuesto |
| [ADR-037](#adr-037) | f2-s2: mover una cita crea una nueva y cancela la anterior | Propuesto |
| [ADR-038](#adr-038) | f2-s4: el reclamo va a la sede de la última cita atendida | Propuesto |
| [ADR-039](#adr-039) | f2-s5: la urgencia da primero la sede y el teléfono, y avisa a la guardia | Propuesto |

---



## ADR-005: La cita es un objeto propio y las franjas libres se calculan

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **Situaciones:** f2-s1, f2-s2, f3-s1, f3-s4 · **Decide:** frente 2 (dueño de `Cita__c`) con el frente 3

### Contexto

Las citas se piden, se mueven y se cancelan por chat, y antes de la consulta el cliente contesta unas preguntas. No hay Salesforce Scheduler ni Field Service.

### Decisión

- `Cita__c` es un objeto propio con `Mascota__c`, `Sede__c`, `Contacto__c`, `Inicio__c`, `Fin__c`, `Tipo__c`, `Estado__c`, `Notas__c`, `Cita_Origen__c` y los campos de cancelación y preconsulta.
- **Estados:** Programada, Confirmada, Atendida, Cancelada y No asistió. **No hay estado Libre.**
- **Tipos:** Consulta, Vacuna, Cirugía y Urgencia.
- **Las franjas libres se calculan** con el horario, los días y la capacidad de `Sede__c`, menos las citas Programadas o Confirmadas. Un solo subflow de disponibilidad lo usan f2-s1, f2-s2 y f3-s1.
- **La duración por tipo** vive en `Tipo_Cita__mdt` (Vacuna = 30 minutos).
- **Las preguntas de la preconsulta** viven en `Pregunta_Preconsulta__c`; las respuestas en `Cita__c.Respuestas_Preconsulta__c` y su estado en `Estado_Preconsulta__c`.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| `Event` | Ningún objeto puede tener un Lookup hacia él, y sus reportes son limitados |
| `ServiceAppointment` | Requiere Scheduler o Field Service, que no están contratados |
| Franjas como registros en estado Libre | Hay que generar y limpiar miles de registros, y la capacidad mayor a 1 se vuelve difícil |
| Duración fija en el Flow | Cambiarla exige editar todos los Flows que la usan |

### Trade-offs

No hay motor de agenda: la disponibilidad se construye en Flow. La duración en CMDT viaja por el pipeline, pero solo la cambia un admin (es configuración que casi no cambia).

### Consecuencias

- La HU f2-s1 lista «Libre» entre los estados, y f3-s1 usa «Agendada» y `Type`; deben alinearse con este ADR (ver conflictos en el registro general).
- Si se contrata Scheduler más adelante, habría que migrar a `ServiceAppointment`.

---



## ADR-006: Los reclamos y las urgencias son `Case`

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **Situaciones:** f2-s4, f2-s5 · **Decide:** frente 2

### Contexto

Un reclamo necesita un número de seguimiento y un plazo de un día hábil (f2-s4). Una urgencia de noche necesita una persona de inmediato y no puede esperar a que se cree un registro (f2-s5).

### Decisión

- `Case` con dos tipos de registro: **Reclamo** y **Urgencia**.
- **Estados:** Nuevo, En curso, Esperando cliente y Cerrado.
- **Motivo (**`Reason`**):** Cobro del plan, Pedido de la tienda online y Otro.
- `CaseNumber` es el número que recibe el cliente.
- El caso Reclamo se liga a `Sede__c`, al hogar, al contacto y, si es un cobro, al `Asset` (ADR-038).
- El caso Urgencia es **opcional** y solo se crea después de que la guardia atendió la urgencia (ADR-039).

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Objeto propio `Reclamo__c` | Pierde el número, los plazos y la relación con la mensajería |
| Crear el caso Urgencia antes del aviso | Retrasa el aviso a la guardia, que la situación prohíbe |
| Sin caso de urgencia | No queda rastro de quién la atendió; se deja opcional |

### Trade-offs

Hay que activar Entitlement Management para el plazo.

### Consecuencias

Los Flows de reclamos y la regla de visibilidad por sede (ADR-022) dependen de que `Case.Sede__c` siempre esté lleno.

---



## ADR-010: Las sedes son un objeto propio y no se asignan a la mascota

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **Situaciones:** f2-s1, f2-s4, f2-s5, f3-s2, f4-s3 · **Decide:** frente 2

### Contexto

Las situaciones necesitan la dirección, el teléfono, el horario, la capacidad, la cola y la administradora de cada sede. El ERD inicial unía la mascota a una sede con `MascotaSedeRelation`, y eso reproduce el problema de hoy: la mascota que cambia de sede queda dos veces.

### Decisión

- `Sede__c` tiene `Ciudad__c`, `Direccion__c`, `Telefono__c`, `Hora_Apertura__c`, `Hora_Cierre__c`, `Dias_Abiertos__c`, `Capacidad_Simultanea__c`, `Urgencias_24h__c`, `Cola__c`, `IsActive__c`, `Horario_Habil__c` (a `BusinessHours`), `Administradora__c` (a `User`) y `Codigo__c` (External Id).
- `Cola__c` guarda el nombre de API de la cola de la sede. Los Flows lo usan en lugar de armar el nombre `Cola_Sede_[Sede]`.
- La sede se registra en cada hecho (cita, vacuna, caso y canje), no en la mascota. Se elimina `MascotaSedeRelation`.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Picklist de sede | No guarda dirección, horario ni administradora |
| `Location` estándar | La HU y la auditoría confirman que el modelo oficial no lo usa |
| CMDT | Ningún registro puede tener un Lookup hacia él |
| Mantener `MascotaSedeRelation` | Duplica la mascota |

### Trade-offs

Las sedes son datos y hay que cargarlas en cada org. Si se renombra una cola, hay que actualizar `Cola__c`.

### Consecuencias

La administradora edita solo el horario, los días y la capacidad de su sede (ADR-021). Regla de validación propuesta: la hora de cierre es posterior a la de apertura y la capacidad es al menos 1.

---



## ADR-014: Las preguntas frecuentes se responden con Knowledge

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **Situaciones:** f2-s3 · **Decide:** frente 2

### Contexto

La mitad de los mensajes son las mismas preguntas, y cada recepcionista contesta como se acuerda. f2-s3 pide «una sola versión» que Natalia o Daniel actualicen sin ayuda, con respuestas distintas por sede, como el parqueadero de Cabecera.

### Decisión

- Activar Lightning Knowledge en la SDO del frente 2 y en la base.
- Cada artículo de `Knowledge__kav` lleva la pregunta y la respuesta.
- **La sede se marca con una categoría de datos «Sede»** (Todas, Chapinero, Chía, Laureles, Envigado, San Fernando y Cabecera). Si el agente no filtra por categoría (**por confirmar**), el nombre de la sede va en el título.
- El agente responde solo con artículos publicados, a través de la Data Library de Data 360.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Respuestas en las instrucciones del agente | La administradora no puede cambiarlas sin ayuda |
| Objeto propio `Pregunta_Frecuente__c` | No tiene versiones ni publicación, y no se conecta de fábrica con el agente |
| Picklist `Alcance_Sede__c` | Repite la lista de sedes; la categoría de datos es el filtro nativo de Knowledge |

### Trade-offs

**Activar Knowledge es irreversible.** Este ADR es la aprobación previa que pide el expediente.

### Consecuencias

- Se quita `Alcance_Sede__c` del diccionario si se confirma la categoría de datos.
- Los artículos son datos y se recrean en la base.
- **Por confirmar:** la licencia de Knowledge para Natalia y Daniel.

---



## ADR-021: Perfil de acceso mínimo y un conjunto de permisos por persona

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **HU:** base-seg-01 · **Decide:** Edgar con Juan Palma

### Contexto

Edgar pide separar los permisos de los procesos de negocio. Si cada HU trae su propio conjunto de permisos, una persona acumula permisos que nadie entiende.

### Decisión

- Todos los usuarios internos tienen el perfil **Minimum Access - Salesforce**.
- Un conjunto de permisos **por persona**, no por HU: `Huellitas_Recepcion`, `Huellitas_Administradora`, `Huellitas_Veterinario`, `Huellitas_EncargadoTienda` y `Huellitas_Agente`.
- Conjuntos adicionales del frente 1: «Administración de precios» (Natalia y Daniel) y los de los asesores de planes y de convenios.
- La gerente ve todo por la jerarquía de roles, sin conjunto propio.
- Ningún usuario de prueba es administrador.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Un perfil por persona | Los perfiles son difíciles de mantener y de desplegar |
| Un conjunto de permisos por HU | Una persona queda con diez conjuntos y nadie sabe qué puede hacer |

### Trade-offs

Cada HU nueva debe ampliar el conjunto de la persona en lugar de crear uno propio, así que varios frentes editan los mismos archivos.

### Consecuencias

El PR de base-seg-01 va antes que las HU de proceso. Los usuarios de prueba se crean solo si se van a usar, porque un usuario no se borra, solo se desactiva.

---



## ADR-022: Visibilidad por objeto y registros propiedad de colas

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **HU:** base-seg-01, f1-s2, f2-s1, f2-s4 · **Decide:** Edgar con Juan Palma

### Contexto

Recepción ve citas de todas las sedes pero edita solo las suyas. La administradora ve solo los reclamos de su sede. Los asesores de planes no ven los interesados de convenios.

### Decisión

| Objeto | Visibilidad general | Cómo se abre |
|---|---|---|
| `Account` y `Mascota__c` | Lectura pública | Edición por conjunto de permisos |
| `Contact` | Controlado por la cuenta | — |
| `Cita__c` | Lectura pública | Edición para el grupo de la sede, porque el dueño es la cola de la sede |
| `Case` | Privado | Regla de compartición por sede |
| `Lead` | Privado | Los miembros de cada cola ven sus Leads |

Los registros que crea el agente se asignan a la cola de la sede o de la ciudad, nunca al usuario del agente. «Ver las citas de su sede» es una vista de lista, no seguridad.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Todo privado con reglas | Recepción no vería la agenda de otras sedes, y el veterinario no vería la mascota en cualquier sede |
| Todo público | La administradora vería reclamos de otras sedes |

### Trade-offs

El agente debe ser miembro de las colas de las seis sedes y de urgencias para poder editar citas de cualquier sede.

### Consecuencias

Las pruebas de seguridad se hacen a mano en el QA cruzado, entrando con cada usuario de prueba.

---



## ADR-024: El usuario del agente tiene permisos mínimos y no borra

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **HU:** base-seg-01 y las HU de los cuatro frentes · **Decide:** Edgar

### Contexto

El agente atiende a personas que no tienen usuario en Salesforce. Si tiene permisos amplios, un error en una instrucción puede cambiar datos de otro cliente.

### Decisión

- El agente **lee** lo que necesita para responder y **crea** solo los registros de sus acciones: Lead, Task, Individual, CPTC, `Cita__c`, `Case`, `Mascota__c` y `Order`.
- **Edita** solo `Estado__c`, `Motivo_Cancelacion__c`, `Canal_Cambio__c` y `Fecha_Cambio__c` de la cita (al mover crea la nueva y cancela la anterior, ADR-037), las respuestas de preconsulta, `Puntos_Muestra__c` y el consentimiento de Promociones.
- **Nunca borra ni convierte Leads**, y no ve `Cita__c.Notas__c`.
- Cada acción valida que el registro pertenezca al hogar de quien escribe.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Ejecutar las acciones como administrador | Cualquier error toca datos de todos los clientes |

### Trade-offs

Cada acción nueva exige revisar el conjunto `Huellitas_Agente`.

### Consecuencias

**Por confirmar en la org:** el perfil y la licencia que exige el usuario de Agentforce.

---



## ADR-027: El paso a una persona se hace con un pendiente y un aviso, sin Omni-Channel

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **Situaciones:** f1-s4, f2-s5 · **Decide:** frentes 1 y 2

### Contexto

f1-s4 pide que un asesor tome la conversación y vea el historial, o que el pendiente quede para el día siguiente. f2-s5 pide que la guardia de Chapinero tome la urgencia en menos de 10 segundos. El equipo decidió no usar Omni-Channel para pasar conversaciones a personas, así que la conversación no se le pasa en vivo a nadie.

### Decisión

- **Comercial (f1-s4):** el agente registra el Lead con `Pidio_Asesor__c` = verdadero y crea una Task «Retomar conversación» en la cola «Asesores comerciales». Al cliente le dice que un asesor lo va a contactar. El asesor ve el historial en la conversación ligada al Lead y lo contacta a más tardar el día siguiente. **No se crea** `Case`**.**
- **Urgencia (f2-s5):** el agente da de inmediato el nombre, la dirección y el teléfono de Chapinero y le pide a la clienta que llame. Al mismo tiempo, un Flow crea una Task de prioridad alta en `Cola_Urgencias_Chapinero` y le manda a la guardia una notificación en la app de Salesforce con el nombre y el celular de la clienta. Si en 2 minutos nadie ha tomado la Task, el Flow avisa a la administradora de Chapinero.
- **Frente 2 (f2-s2, f2-s3 y f2-s4):** cuando el agente no puede resolver (no hay cita o no se identifica al cliente, no hay respuesta publicada, o el celular no es de ningún contacto), deja una Task «Retomar conversación» en la cola de recepción de la sede, sin cola por defecto. Si no se conoce la sede, el agente la pregunta.
- Omni-Channel se usa solo para el flujo que conecta el agente a WhatsApp y al chat web.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Omni-Channel con «Route Work» a la cola | Hay que configurar presencia, capacidad y colas en cada org, y Testing Center no simula el paso a una persona |
| Objeto propio de solicitudes de asesor | Repite lo que hacen Lead y Task |
| `Case` para el pase comercial | Mezcla ventas con reclamos |
| `Case` de urgencia para avisar a la guardia | f2-s5 dice que el caso se crea después de que una persona atiende la urgencia |

### Trade-offs

Nadie conversa en vivo con el cliente dentro de Salesforce; el asesor o la guardia lo llaman por teléfono. En la urgencia, lo que llega en menos de 10 segundos es el aviso a la guardia y no la conversación.

### Consecuencias

- Los criterios 3 y 4 y el supuesto S-4 de f2-s5 ya se ajustaron en la HU, igual que f2-s2, f2-s3 y f2-s4. La parte de f1-s4 donde un asesor toma la conversación debe ajustarse a este ADR.
- En el ADR-018, Omni-Channel queda solo para el flujo que conecta el agente al canal.
- El ADR-025 pasa a la Opción A: un agente con un subagente por frente.
- La Task, la notificación y el aviso a los 2 minutos se prueban a mano. **Por confirmar en la org:** que la ruta programada del Flow acepte 2 minutos.

---



## ADR-029: La marca del Site y del chat se aplica sin código

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **HU:** f2-extra · **Decide:** frente 2

### Contexto

La dueña quiere un chat «con nuestra cara». El Site y el chat se configuran en dos lugares distintos, y el chat no admite CSS propio.

### Decisión

- Una **ficha de marca** con el logo, los colores en hexadecimal y la fuente. Si son ficticios, la ficha lo dice.
- El Site usa el tema de Experience Builder; el chat usa la sección Branding del despliegue de Enhanced Chat.
- Si la fuente no se aplica en el chat, se usa la más parecida y se anota en la ficha.
- La función va antes que la imagen: nada de la marca puede recortar textos o botones.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| CSS o LWC propio | El chat no lo admite, y Apex o LWC exigen un ADR aprobado por Edgar |
| Incluir el perfil de WhatsApp | Lo aprueba Meta y toma tiempo; queda fuera |

### Trade-offs

El resultado se limita a lo que permite la configuración.

### Consecuencias

**Por confirmar:** si el Site y el Branding viajan como metadata; si no, van como pasos RB-f2 para Edgar.

---



## ADR-036: f2-s1: agendar crea la cita solo cuando la clienta elige la franja

**Estado:** Propuesto · **Fecha:** 2026-11-23 · **Situaciones:** f2-s1 · **Decide:** frente 2

### Contexto

La clienta pide una vacuna para el sábado en Chía. Dos clientas pueden ver la misma franja al mismo tiempo.

### Decisión

- El agente ofrece como máximo 5 franjas de 30 minutos del día pedido, entre las 7:00 a. m. y las 6:30 p. m., ordenadas de la más temprana a la más tardía.
- **La franja ofrecida no se reserva:** la cita se crea en Programada cuando la clienta elige, después de volver a comprobar la capacidad.
- La cita queda con la cola de la sede como dueña (leída de `Sede__c.Cola__c`).
- Sin cupo, se ofrece el siguiente día abierto dentro de 14 días (el día pedido cuenta como el día 1). Un domingo se responde con el horario y hasta 5 franjas: hasta 3 del sábado anterior, si es hoy o más adelante, y el resto del lunes siguiente. No hay anticipación mínima. El agente consulta `Cita_ConsultarHorariosLibres` dos veces, una por día; el Flow no cambia.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Reservar la franja al ofrecerla | Bloquea franjas de conversaciones abandonadas |
| Ofrecer otra sede | Fuera del alcance de la HU |

### Trade-offs

Si dos clientas eligen la misma franja, la segunda recibe otra oferta.

### Consecuencias

Confirmada la pone f3-s1, no esta HU.

---



## ADR-037: f2-s2: mover una cita crea una nueva y cancela la anterior

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **Situaciones:** f2-s2, f3-s1 · **Decide:** frente 2 con Edgar

### Contexto

La HU f2-s2 se contradice: el criterio 4 y el supuesto S-4 dicen que mover cambia la misma cita y conserva su número, y la parte técnica y los datos de prueba dicen que se crea una cita nueva con `Cita_Origen__c` y la anterior queda Cancelada con motivo Movida.

### Decisión

**Crear una cita nueva y cancelar la anterior**, en ese orden:

- La nueva lleva `Cita_Origen__c` = la anterior.
- La anterior queda Cancelada con motivo Movida y el canal del cambio.
- Si la creación falla, la anterior no se toca.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Cambiar `Inicio__c` y `Fin__c` de la misma cita | Conserva el número, pero pierde el rastro de las reprogramaciones, que mide la inasistencia |

### Trade-offs

La cita movida tiene un número nuevo, así que el mensaje al cliente debe dar el número nuevo.

### Consecuencias

El criterio 4 y el supuesto S-4 de f2-s2 ya se corrigieron en la HU. f3-s1 reutiliza el mismo Flow `Cita_Mover`, y el recordatorio de la cita Cancelada no debe salir.

---



## ADR-038: f2-s4: el reclamo va a la sede de la última cita atendida

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **Situaciones:** f2-s4 · **Decide:** frente 2

### Contexto

El cliente no tiene que decir la sede, pero la administradora de esa sede debe ver el reclamo con su plazo y recibir avisos.

### Decisión

- La sede del caso es la de la **última cita atendida del hogar**. Si no hay citas atendidas, el agente pregunta la sede.
- El caso va a la cola de esa sede con un Entitlement que mide la **primera respuesta: 1 día hábil**, con aviso 2 horas hábiles antes y otro al vencer, ambos a la administradora.
- El hito se cumple cuando el caso pasa a En curso.
- El agente hace como máximo dos preguntas: la sede y, si el hogar tiene varios planes, la mascota.
- Si el celular no es de ningún contacto, el agente pregunta la sede, deja una Task «Retomar conversación» en la cola de esa sede para que una persona lo contacte (ADR-027) y no crea el caso.

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Preguntar siempre la sede | Suma un paso innecesario para la mayoría |
| Sede fija por hogar | El hogar puede ir a varias sedes |

### Trade-offs

**Por confirmar en la org:** `Entitlement` exige un `AccountId`; un Entitlement por sede necesita una cuenta interna de Huellitas que los agrupe.

### Consecuencias

Los avisos dependen del tiempo; cómo simularlo en la SDO queda por confirmar.

---



## ADR-039: f2-s5: la urgencia da primero la sede y el teléfono, y avisa a la guardia

**Estado:** Propuesto · **Fecha:** 2026-11-30 · **Situaciones:** f2-s5 · **Decide:** frente 2

### Contexto

«Una urgencia no puede esperar a que un sistema le haga cinco preguntas.» La urgencia se reconoce y se avisa antes que cualquier otra cosa.

### Decisión

- El primer mensaje trae el nombre, la dirección y el teléfono de la sede con `Urgencias_24h__c`, sin importar la hora ni la ciudad, y le pide a la clienta que llame a ese teléfono.
- No hace preguntas ni da consejos médicos.
- En menos de 10 segundos la guardia recibe un aviso con el nombre y el celular de la clienta (ADR-027).
- El caso Urgencia es opcional y solo se crea después de que la guardia atendió la urgencia (ADR-006).

### Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Pedir nombre y mascota primero | La situación lo prohíbe |
| Chapinero fijo en el mensaje | Si cambia la sede de urgencias, hay que desplegar |

### Trade-offs

La guardia recibe el aviso sin datos de la mascota, y la clienta tiene que llamar porque la guardia no le escribe por el chat.

### Consecuencias

La lista de situaciones que cuentan como urgencia la define el jefe médico de Chapinero.
