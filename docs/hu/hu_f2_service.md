# HU - F2 SERVICE

Equipo: Tatiana Hernández Luna - John Alejandro Pastor

Alineada con el diccionario del modelo de datos (v3), con el registro de decisiones de arquitectura (ADR-000 a ADR-049) y con el modelo compartido de PR-A y PR-B. El paso a una persona sigue el ADR-027 (Task y aviso, sin Omni-Channel).

---

## f2-s1 · Pedir una cita

### Ficha

| Campo | Valor |
|---|---|
| Estado | Borrador |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | 8 SP / XL |
| Prioridad de ejecución | 1 de 17 (orden global de las 17 situaciones) |
| Depende de | s2-base, base-seg-01 |
| Habilita a | f2-s2, f3-s1 |

### HU funcional

**Situación:** una clienta escribe: «Necesito cita para vacunar a Rocky el sábado en Chía».

**Persona:** cliente de Huellitas (referencia: Carolina Méndez · dueña de dos gatos, Mishi y Tomate, Bogotá). Carolina es solo la referencia del tipo de cliente; en las pruebas y en las pantallas se usa Paula Herrera.

**Como** cliente de Huellitas,
**Quiero** pedir una cita de vacunación para mi mascota el sábado en Chía, escribiendo a Huellitas,
**Para** agendar sin una conversación de diez mensajes y una llamada.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385). WhatsApp y chat web de la página, con sus casos de prueba. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. Por WhatsApp, el agente identifica a la clienta por su número de celular, sin pedirle documento ni formulario, y confirma que Rocky es una mascota de su hogar antes de ofrecer horarios.
2. En la misma conversación le ofrece como máximo 5 franjas de 30 minutos de ese sábado en Chía, de la más temprana a la más tardía. Todas empiezan entre las 7:00 a. m. y las 6:30 p. m., ninguna ha pasado ya y ninguna tiene ocupada la capacidad de la sede.
3. Al elegir una franja se crea la cita con la mascota, la clienta, la sede (Chía), el tipo Vacuna, el estado Programada, una duración de 30 minutos y la cola de Chía como dueña.
4. La clienta recibe en la misma conversación un mensaje con el nombre de la mascota, la fecha (dd/mm/aaaa), la hora, la sede y el número de la cita.
5. La cita queda en Programada: agendada, a la espera de que la clienta la confirme cuando le llegue el recordatorio. El estado Confirmada lo pone f3-s1, no esta HU.
6. La recepción de Chía ve la cita en la vista «Agenda Sede Chía». Si con esa cita se llena la capacidad de la franja, la franja deja de ofrecerse a otra clienta.
7. Si el sábado no tiene franjas libres en Chía, el agente lo dice y ofrece el siguiente día abierto con franjas libres en Chía, dentro de los próximos 14 días. Si no hay ninguno, lo dice y no ofrece nada. No crea ninguna cita hasta que la clienta elija una.
8. Si pide un domingo, el agente le explica el horario (lunes a sábado, de 7:00 a. m. a 7:00 p. m.) y le ofrece como máximo 5 franjas libres de 30 minutos, de la más temprana a la más tardía: hasta 3 del sábado anterior, solo si ese sábado es hoy o más adelante y tiene franjas que no han pasado, y el resto del lunes siguiente. Si el sábado no tiene franjas, ofrece solo las del lunes. Al final pregunta si quiere ver más horarios. No hay anticipación mínima: se ofrece cualquier franja que no haya empezado.
9. Los criterios 2 a 8 se cumplen igual por el chat web de la página. Ahí la clienta se identifica con su celular (ver S-6).
10. En el camino que sí tiene cupo, desde el primer mensaje hasta el mensaje de la cita la clienta escribe como máximo 4 mensajes, y la conversación no pasa a una persona.

**Condiciones**
- Canales: WhatsApp y el chat de la página.
- La agenda hoy está en un cuaderno en cada sede.
- Las sedes abren de lunes a sábado, de 7:00 a. m. a 7:00 p. m.
- Sin Salesforce Scheduler: las citas funcionan con lo ya contratado.
- La clienta escribe primero, así que no se usa plantilla de WhatsApp.
- Solo vacunación. Una consulta médica o una urgencia no se agenda por este camino (las urgencias son f2-s5).

**Supuestos**
- S-1: una cita de vacunación dura 30 minutos.
- S-2: «horario libre» es una franja de 30 minutos, dentro del horario de la sede, donde las citas programadas o confirmadas que se cruzan son menos que la capacidad de la sede. La capacidad de Chía en producción queda por confirmar; en las pruebas es 1.
- S-3: si no hay horarios libres, se ofrece primero otro día en la misma sede. Ofrecer la sede más cercana queda fuera de esta HU.
- S-4: no se migra el calendario de Google de Laureles; se parte de una agenda nueva.
- S-5: Rocky ya está registrado como mascota del hogar. Si no lo está, depende de f3-s2 y esta HU no lo registra.
- S-6: en el chat de la página la clienta se identifica con su celular y se verifica con un código de 6 dígitos que llega al correo registrado del contacto. Si el contacto no tiene correo, se verifica con un dato de su cita. Así lo implementa el agente Global (Contacto_EnviarCodigo y Contacto_VerificarCodigo); la prueba de extremo a extremo queda por hacer en el QA cruzado.
- S-7: «el sábado» es el primer sábado desde mañana en adelante. Confirma Juan Palma.
- S-8: las franjas libres se calculan con el horario y la capacidad de la sede; no se crean citas en estado Libre.
- S-9: cualquier persona activa del hogar (titular, pagador o cuidador) puede agendar para las mascotas del hogar.
- S-10: la franja que se ofrece no se reserva; solo queda tomada cuando se crea la cita.
- S-11: los festivos no cambian las franjas. Qué hace Huellitas en un festivo no está en la historia.
- S-12: la cita se crea con tipo Vacuna a partir de lo que pide la clienta. No se pregunta qué vacuna: lo decide el veterinario. Las vacunas ya puestas son de f3-s3 y no intervienen.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar*
- `Account` (Hogar): hogar de la clienta y de la mascota.
- `Contact`: la clienta que pide la cita (su `MobilePhone` es la llave de WhatsApp).
- `AccountContactRelation`: rol de la persona en el hogar (titular, pagador, cuidador).
- `MessagingEndUser` y `MessagingSession`: conversación de WhatsApp y chat web.

*Objetos personalizados*
- `Mascota__c`: `Hogar__c` (Lookup a `Account`), `Especie__c`.
- `Cita__c`: `Mascota__c`, `Sede__c`, `Contacto__c`, `Inicio__c`, `Fin__c`, `Tipo__c`, `Estado__c`.
- `Sede__c`: `Hora_Apertura__c`, `Hora_Cierre__c`, `Dias_Abiertos__c`, `Capacidad_Simultanea__c` y `Cola__c` (ya existen en el modelo compartido, PR-B).
- `Tipo_Cita__mdt` (Custom Metadata): VACUNA, `Duracion_Minutos__c` = 30.

*Flows y acciones*
- Flows: `Mascota_ListarPorContacto`, `Cita_ConsultarHorariosLibres` (con una entrada opcional «a partir de qué hora», para ofrecer otras horas del mismo día; sin cambios al modelo), `Cita_Agendar` y `Cita_AsignarColaSede`.
- Agente: tema `Agendar_Cita` con 3 acciones (las 3 primeras).
- Canal: WhatsApp y chat web del Site.
- Vista de lista: `Agenda_Sede_Chia`.

**Configuración**
- Horario, días abiertos y capacidad de la sede: campos de `Sede__c` (los edita la administradora).
- Duración de la cita: 30 min en `Tipo_Cita__mdt` (supuesto S-1).
- Instrucciones de asignación: configuración del tema `Agendar_Cita`.
- Cola de la sede: se lee de `Sede__c.Cola__c`, que es un campo de texto con el nombre de la cola (ADR-036). `Cita_AsignarColaSede` busca la cola por ese nombre.
- Franjas: se calculan con horario y capacidad, no son registros «Libre» (supuesto S-8).

**Seguridad**
- Se aplica la HU base-seg-01. La clienta no accede a Salesforce.
- `Huellitas_Recepcion` (Chía): ve todas las citas, edita las de su sede (por la cola), crea.
- `Huellitas_Administradora`: ve todas, edita las citas de su sede y 4 campos de `Sede__c`.
- `Huellitas_Veterinario`: ve mascota de cualquier sede y citas; edita solo `Notas__c`.
- `Huellitas_Agente`: lee `Account`, `Contact`, `Mascota__c` y `Sede__c`; lee y crea `Cita__c`; no edita; no ve `Notas__c`.
- Dueño de la cita: `Cola_Sede_Chia` (la asigna `Cita_AsignarColaSede`).

**Datos de prueba** (`QA-` en hogares, mascotas y citas; nunca en nombres de personas)
- `QA-Hogar Herrera`: Paula Herrera (celular = WhatsApp del tester), mascota `QA-Rocky` (perro).
- `QA-Hogar Prieto`: Diana Prieto, mascota `QA-Luna`.
- Sede Chía sin prefijo, capacidad = 1 en pruebas.
- Citas `QA-semilla` (marca en `Notas__c`) el sábado 21/11/2026: 8:00 a. m., 8:30 a. m. y 9:30 a. m.
- Testing Center: `F2_S1_Agendar_Cita` (T-1 a T-5: sábado, sin cupo, domingo, urgencia, consulta médica).
- QA cruzado a mano: M-1 a M-7 (WhatsApp real, chat web, dos sesiones a la vez).
- M-8: pedir «Otra hora de este día» después de ver las primeras 5 franjas y comprobar que salen las siguientes y que ninguna se repite. Si ya no quedan, el agente lo dice y ofrece otro día.

**Dependencias**
- base-seg-01 (permission sets y colas).
- s2-base: modelo compartido (`Sede__c`, `Cita__c`, `Mascota__c`).
- ADR de organización del agente y s3-entrada.
- f3-s2 (registrar mascota) y f2-s2 (mover/cancelar; comparte `Cita_ConsultarHorariosLibres`).
- Prototipo: [pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1392).
- `Account`, `Contact` y `Mascota__c` entran a Data 360.

**Despliegue**
- PR: rama del frente 2 hacia `main`, uno por historia. Título: `[f2-s1] Pedir una cita`.
- Por metadata: los 4 Flows, `Tipo_Cita__mdt`, tema y acciones del agente, vista `Agenda_Sede_Chia`, prueba `F2_S1_Agendar_Cita`.
- No viaja en este PR: `Account` y `Contact` (estándar); `Mascota__c`, `Cita__c` y `Sede__c` (van en el PR del modelo compartido).
- Runbook: RB-base-flows (activar los 4 Flows), RB-f2-01 (activar agente y canal), RB-f2-02 (cargar datos de prueba).

**Autor:** John Alejandro Pastor con Tatiana Hernández Luna.

**ADR que la respaldan:** 005, 010, 013, 022, 036.

---

## f2-s2 · Mover o cancelar una cita

### Ficha

| Campo | Valor |
|---|---|
| Estado | Borrador |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | 3 SP / M |
| Prioridad de ejecución | 6 de 17 (orden global de las 17 situaciones) |
| Depende de | f2-s1 |
| Habilita a | f3-s1 |

### HU funcional

**Situación:** un cliente escribe desde el chat de la página web: «No puedo ir el jueves, ¿me la pasan al lunes?». Otra clienta escribe por WhatsApp que cancela la de mañana.

**Persona:** cliente de Huellitas (referencia: Carolina Méndez · dueña de dos gatos, Mishi y Tomate, Bogotá).

**Como** cliente con una cita agendada,
**Quiero** moverla o cancelarla por el chat de la página o por WhatsApp,
**Para** no tener que llamar.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385). Chat de la página y WhatsApp en la misma pantalla. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. Por WhatsApp, el agente reconoce al cliente por su número. En el chat de la página le pide el celular y una confirmación (el nombre de la mascota o la fecha de la cita) antes de cambiar nada.
2. Le muestra sus próximas citas, hasta 5 y la más cercana primero. Si solo tiene una, se la propone directamente.
3. Antes de mover o cancelar, repite lo que va a hacer («¿Te la paso al lunes 30/11/2026 a las 10:00 a. m.?») y solo lo hace cuando el cliente dice que sí.
4. Para mover, ofrece hasta 5 horarios libres del día que pidió, en la misma sede. Al elegir, se crea una cita nueva en el día y la hora elegidos, en estado Programada y con un número nuevo, ligada a la anterior. La anterior queda Cancelada con motivo Movida y el canal del cambio, y su horario vuelve a quedar libre. El agente le da al cliente el número nuevo.
5. Para cancelar, la cita queda en estado Cancelada y su horario libre. El agente confirma con la mascota, fecha, hora y sede. El motivo, el canal y la fecha del cambio quedan en la cita.
6. No se puede mover a una fecha pasada, a un domingo, fuera del horario de la sede (7:00 a. m. a 7:00 p. m.) ni a un horario ocupado. En esos casos el agente dice «No hay espacio ese día, ¿otro día?», ofrece horarios de los próximos 14 días y no cambia nada.
7. El cliente solo ve y cambia citas de su hogar. Si no tiene citas próximas o no se logra identificar, el agente dice «No encuentro una cita a tu nombre. Una persona de Huellitas te va a contactar», no cambia nada y deja una Task «Retomar conversación» en la cola de recepción de la sede para que una persona lo contacte.
8. Por WhatsApp y por chat el resultado es el mismo y el cliente no necesita llamar: máximo 4 mensajes suyos por WhatsApp y 6 por el chat.

**Condiciones**
- Canales: WhatsApp y chat de la página, con el mismo resultado.
- Sin Salesforce Scheduler.
- El cliente escribe primero: no usa plantilla de WhatsApp.
- La meta de bajar la inasistencia de 18 % a menos de 10 % se mide con `Estado__c` en un reporte; no es criterio de esta HU.

**Supuestos**
- S-1: se puede cancelar sin límite de anticipación. Confirma Juan Palma.
- S-2: el celular identifica al cliente pero no lo autentica, por eso en el chat se pide también un dato de la cita. Confirma Edgar.
- S-3: «la suya» son las citas de las mascotas de su hogar. Confirma Juan Palma.
- S-4: mover es crear una cita nueva con número nuevo y cancelar la anterior con motivo Movida (ADR-037). Confirma Edgar.
- S-5: solo se mueve dentro de la misma sede y con la misma duración. Confirma Juan Palma.
- S-6: si no hay cita o no se identifica, el agente deja una Task «Retomar conversación» en la cola de recepción de la sede (ADR-027). Si no se conoce la sede, el agente la pregunta antes de dejar la Task. Confirma Edgar.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar*
- `Contact`: para reconocer al cliente por su celular.
- `Account` (Hogar): de ahí salen las mascotas del cliente.
- `MessagingEndUser`: la conversación de WhatsApp y del chat.
- `Task`: el pendiente «Retomar conversación» cuando no hay cita o no se identifica al cliente.

*Objetos personalizados*
- `Cita__c`: la misma de f2-s1. Mover crea una cita nueva (`Estado__c` = Programada, `Cita_Origen__c` = la anterior) y deja la anterior en Cancelada con `Motivo_Cancelacion__c` = Movida. Cancelar deja `Estado__c` = Cancelada con `Motivo_Cancelacion__c` = Cancelada por la clienta. En los dos casos se llenan `Canal_Cambio__c` y `Fecha_Cambio__c`. No se crean campos nuevos: ya existen en el modelo compartido (PR-B).
- `Mascota__c` y `Sede__c`: solo se leen.

*Flows y acciones*
- Flows: `Cita_ConsultarProximas`, `Cita_Mover`, `Cita_Cancelar` y `Pendiente_RetomarConversacion` (nombre propuesto; es el mismo de f2-s3 y f2-s4: se construye una vez, en la primera de las tres HU que se entregue, y crea la Task cuando no hay cita).
- Para saber si un horario está libre se usa el Flow de f2-s1 (`Cita_ConsultarHorariosLibres`).
- `Cita_Mover` primero crea la cita nueva y después cancela la anterior con motivo Movida; si la creación falla, la anterior no se toca.
- Acciones del agente: tema `Gestionar_Cita` con cuatro acciones (`Cita_ConsultarProximas`, `Cita_ConsultarHorariosLibres`, `Cita_Mover` y `Cita_Cancelar`).
- Canal: el mismo agente para WhatsApp y para el chat de la página.

**Configuración**
- Horario, días abiertos y capacidad: los mismos de la sede que usa f2-s1.
- Cancelar: sin límite de anticipación por ahora. Si Edgar define un mínimo de horas, se configura aparte y no queda fijo en el Flow.
- Máximos: 5 citas, 5 horarios y 14 días hacia adelante cuando no hay espacio.
- Textos del agente: confirmar el movimiento, confirmar la cancelación, «No encuentro una cita a tu nombre» y «No hay espacio ese día, ¿otro día?».
- Historial de campos activado en `Estado__c` de la cita, para saber quién cambió qué y cuándo (ya activo en PR-B). El rastro de las reprogramaciones lo da `Cita_Origen__c`.

**Seguridad**
- El cliente no entra a Salesforce. Que solo toque su cita lo valida el Flow, comparando el contacto de la conversación con el hogar de la cita.
- Agente: lee lo mismo que en f2-s1; crea la cita nueva al mover; edita `Estado__c`, `Motivo_Cancelacion__c`, `Canal_Cambio__c` y `Fecha_Cambio__c` de la cita anterior; crea la Task del pendiente. No borra. Tiene que estar en las colas de las 6 sedes porque cambia citas de cualquier sede (ya está en base-seg-01).
- Recepción y Administradora: ven todas las citas y editan las de su sede. Veterinario: solo ve.

**Datos de prueba** (`QA-` en hogares, mascotas y citas; nunca en nombres de personas)
- Paula Herrera, hogar `QA-Hogar Herrera`, mascota `QA-Rocky`. Cita del jueves a las 9:00 a. m. en Chía. Pide por el chat pasarla al lunes a las 10:00 a. m. Debe quedar una cita nueva el lunes, en Programada, con número nuevo (el agente lo da en el mensaje) y `Cita_Origen__c` = la anterior; la anterior Cancelada con motivo Movida y canal Chat web, y el jueves 9:00 a. m. libre.
- Diana Prieto, hogar `QA-Hogar Prieto`, mascota `QA-Luna`. Cita para el día siguiente a la prueba. Cancela por WhatsApp. Debe quedar Cancelada, con motivo Cancelada por la clienta y canal WhatsApp, y su horario libre.
- Las citas de prueba se marcan en `Notas__c` con «QA-semilla» y no se buscan por su número, porque el número se asigna solo.
- Casos que deben fallar sin cambiar nada: lunes sin horario libre, mover la cita de otro hogar, mover a un domingo, mover a una fecha pasada.
- Casos que dejan la Task «Retomar conversación» y no cambian ninguna cita: número que no es de un contacto y cliente sin citas próximas.
- Testing Center (prueba `F2_S2_Gestionar_Cita`): mover, cancelar, sin citas próximas y mover a un domingo.
- A mano en el QA cruzado: identificación real por WhatsApp, chat web con celular y confirmación, intentar mover la cita de otro número, y dos conversaciones que eligen el mismo horario.

**Dependencias**
- f2-s1 (la cita y la consulta de horarios libres).
- base-seg-01 (permisos del agente y colas; las colas de sede admiten Task).
- ADR de organización del agente y s3-entrada (por dónde entra la conversación).
- f3-s1: al mover se crea una cita nueva, así que el recordatorio de la cita Cancelada no debe salir y el de la nueva sí.
- Prototipo: [pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=251-23598).

**Despliegue**
- PR: rama del frente 2 hacia `main`, uno por historia. Título: `[f2-s2] Mover o cancelar una cita`.
- Por metadata: los 3 Flows, el tema y sus acciones, el historial de campos, el ajuste de la vista de agenda para ocultar las canceladas y la prueba de Testing Center.
- A mano (runbook): activar los Flows (RB-base-flows), activar el tema del agente y poner al agente en las 6 colas.

**Autor:** John Alejandro Pastor con Tatiana Hernández Luna.

**ADR que la respaldan:** 005, 013, 027, 037.

---

## f2-s3 · Una pregunta de las de siempre

### Ficha

| Campo | Valor |
|---|---|
| Estado | Borrador |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | 5 SP / L |
| Prioridad de ejecución | 10 de 17 (orden global de las 17 situaciones) |
| Depende de | s2-base |
| Habilita a | (ninguna) |

### HU funcional

**Situación:** alguien pregunta por WhatsApp cuántas horas de ayuno necesita su perro antes de una cirugía, y otra persona pregunta en el chat de la página si la sede de Cabecera tiene parqueadero.

**Persona:** cliente de Huellitas (referencia: Carolina Méndez · dueña de dos gatos, Mishi y Tomate, Bogotá).

**Como** cliente de Huellitas con una duda frecuente,
**Quiero** recibir al momento la respuesta a las preguntas de siempre, por WhatsApp o por el chat de la página,
**Para** no esperar a que la recepción me conteste.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=492-4179). WhatsApp, chat web de la página y consola de Natalia y de la recepción, con sus casos de prueba. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. Por WhatsApp, la pregunta «¿cuántas horas de ayuno necesita mi perro antes de una cirugía?» recibe respuesta en la misma conversación, sin que intervenga una persona, con las horas que dice la respuesta publicada.
2. Por el chat de la página, la pregunta «¿la sede de Cabecera tiene parqueadero?» recibe respuesta en la misma conversación, sin que intervenga una persona, con el dato de la sede de Cabecera.
3. La respuesta que da el agente coincide con la respuesta publicada: mismo dato (las horas de ayuno, sí o no al parqueadero). Si la recepción consulta esa misma respuesta, ve lo mismo.
4. Si la respuesta cambia según la sede, el agente responde la de la sede por la que preguntan. Si no dicen la sede, el agente pregunta de cuál antes de responder.
5. Cuando Natalia o Daniel cambia una respuesta y la publica (por ejemplo, las horas de ayuno de 8 a 12), la siguiente conversación recibe el dato nuevo, sin que nadie despliegue ni programe nada.
6. Si no hay una respuesta publicada para la pregunta, el agente no inventa: dice que no tiene esa respuesta publicada y que una persona de Huellitas lo va a contactar, deja una Task «Retomar conversación» en la cola de recepción de la sede y no da ningún dato.
7. La misma pregunta por WhatsApp y por el chat de la página recibe la misma respuesta.

**Condiciones**
- Canales: WhatsApp y el chat de la página.
- Hay una sola versión de cada respuesta. Antes, dos sedes podían dar precios distintos para lo mismo.
- Quien actualiza las respuestas es Natalia o Daniel, no un programador.
- Yulieth, la recepcionista de Chapinero, no debe tener que responder las mismas preguntas frecuentes.

**Supuestos**
- S-1: hay respuestas distintas por sede, como el parqueadero de Cabecera. Confirma Juan Palma.
- S-2: si el agente no tiene la respuesta, deja una Task «Retomar conversación» en la cola de recepción de la sede por la que preguntan (ADR-027). Si no se sabe la sede, el agente la pregunta. Confirma Edgar.
- S-3: las respuestas generales (ayuno, precios, horarios) las aprueban Natalia o Daniel, como dice la historia. Las de una sola sede (parqueadero) las aprueba la administradora de esa sede. Confirma Edgar.
- S-4: «en el momento» significa menos de 1 minuto desde que el cliente escribe. Confirma Juan Palma.
- S-5: si la pregunta no dice la sede y la respuesta varía por sede, el agente pregunta cuál. Confirma Juan Palma.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar*
- Knowledge (`Knowledge__kav`): los artículos con las respuestas, una sola versión de cada una.
- `MessagingEndUser`: la conversación de WhatsApp y del chat. No hace falta saber quién pregunta: las respuestas son información general.
- `Task`: el pendiente «Retomar conversación» cuando no hay respuesta publicada.

*Objetos personalizados:* ninguno. Todo se hace con objetos estándar.

*Flows y acciones*
- Flow: `Pendiente_RetomarConversacion` (nombre propuesto): crea la Task en la cola de recepción de la sede. Es el mismo de f2-s2 y f2-s4: se construye una vez, en la primera de las tres HU que se entregue.
- Acciones del agente: tema `Responder_Pregunta`, que contesta con los artículos publicados. Cuando no hay respuesta, llama a la acción `Pendiente_RetomarConversacion`.
- Canal: el mismo agente para WhatsApp y para el chat de la página.
- Data Library / grounding de Knowledge, que necesita Data 360 (por confirmar en la org).

**Configuración**
- Instrucciones del tema: responde solo con lo publicado, no inventa, no repite el título del artículo, y si no hay respuesta lo dice y crea el pendiente para que una persona lo contacte.
- Si la respuesta cambia por sede y no dijeron cuál, el agente pregunta de cuál sede.
- Sede: categoría de datos «Sede» con los valores Todas, Chapinero, Chía, Laureles, Envigado, San Fernando y Cabecera. Por confirmar en la org que el agente la use para filtrar; si no, el nombre de la sede va en el título del artículo.
- Quienes publican: Natalia y Daniel, directamente. Si Huellitas pide que otra persona apruebe, se agrega un proceso de aprobación después.
- Textos del agente: «No tengo esa respuesta publicada. Una persona de Huellitas {sede} te va a contactar.» y «¿De qué sede me preguntas?».

**Seguridad**
- El cliente no entra a Salesforce y no necesita identificarse.
- Natalia y Daniel: autores de Knowledge. Natalia con `Huellitas_Administradora` y Daniel con un permission set de su rol (`Huellitas_EncargadoTienda`), que se agrega a base-seg-01. La licencia de Knowledge para los dos queda por confirmar en la org.
- Agente: solo lee los artículos publicados y crea la Task del pendiente; no edita nada.
- Recepción: lee los mismos artículos que el agente. Veterinario y Administradora de otras sedes: solo leen.

**Datos de prueba** (`QA-` en lo que solo existe para probar; nunca en nombres de personas)
- Dos artículos: «QA-Ayuno antes de una cirugía» (para todas las sedes, con una cifra ficticia de horas) y «QA-Parqueadero Cabecera» (con un sí o no ficticio). El agente no repite el título al responder.
- Preguntas de prueba: las dos de la situación, una sin respuesta publicada («¿atienden tortugas?») y «¿tienen parqueadero?» sin decir la sede.
- Cambio de respuesta: la administradora de prueba (Patricia Lozano) cambia las horas de ayuno de 8 a 12, publica, y la siguiente conversación debe traer 12.
- Testing Center (prueba `F2_S3_Responder_Pregunta`): ayuno, parqueadero de Cabecera, pregunta sin respuesta y pregunta sin sede. Son preguntas de un solo turno y Testing Center puede cubrirlas.
- A mano en el QA cruzado: la pregunta real por WhatsApp y por el chat web, que la respuesta cambie al publicar, que sea la misma por los dos canales, y que quede la Task en la cola de la sede cuando no hay respuesta.

**Dependencias**
- base-seg-01 (permiso de autor de Knowledge para la administradora y el encargado de la tienda; las colas de sede admiten Task).
- ADR de activación de Lightning Knowledge (no se puede desactivar una vez activado).
- Data 360 y Data Library / grounding habilitados en la SDO.
- ADR de organización del agente y s3-entrada (por dónde entra la conversación).
- Prototipo: [pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=492-4179).

**Despliegue**
- PR: rama del frente 2 hacia `main`, uno por historia. Título: `[f2-s3] Una pregunta de las de siempre`.
- Por metadata: el Flow `Pendiente_RetomarConversacion` (si no lo trajo antes f2-s2 o f2-s4), el tema y la acción del agente, las categorías de datos y la prueba de Testing Center. Qué parte de Knowledge viaja por metadata queda por confirmar en la org.
- A mano (runbook): activar Lightning Knowledge (con su ADR), activar Data Library / grounding, cargar los artículos (son datos, no metadata), dar licencia y permiso de autor a Natalia y Daniel, y activar el tema del agente.

**Autor:** John Alejandro Pastor con Tatiana Hernández Luna.

**ADR que la respaldan:** 013, 014, 027.

---

## f2-s4 · Poner un reclamo

### Ficha

| Campo | Valor |
|---|---|
| Estado | Borrador |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | 5 SP / L |
| Prioridad de ejecución | 15 de 17 (orden global de las 17 situaciones) |
| Depende de | s2-base, f2-s1 |
| Habilita a | (ninguna) |

### HU funcional

**Situación:** un cliente escribe molesto que le cobraron dos veces la mensualidad del plan.

**Persona:** Natalia Restrepo · administradora de la sede Laureles (Medellín).

**Como** administradora de sede,
**Quiero** que los reclamos de mi sede me lleguen con su plazo de respuesta,
**Para** enterarme antes de que el cliente escriba tres veces.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=494-4377). WhatsApp y consola de reclamos, con el caso del celular sin contacto y la vista vacía. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. Cuando un cliente escribe su reclamo por WhatsApp o por el chat, queda un caso de tipo Reclamo con el contacto, el hogar, la sede, el origen (WhatsApp o Chat web) y el texto del cliente, sin que tenga que repetirlo.
2. En el mismo mensaje en que confirma el registro, el agente le da al cliente el número de seguimiento del caso.
3. Si el reclamo es por el cobro del plan, el caso queda ligado al plan del hogar. Si el hogar tiene varios planes, el agente pregunta de cuál mascota es el cobro.
4. Si el reclamo es por un pedido de la tienda online, el caso queda con motivo Pedido de la tienda online y el pedido se queda en el texto del caso, sin ligarse a ningún plan.
5. El caso va a la sede de la última cita atendida del hogar. Si el hogar no tiene citas atendidas, el agente pregunta la sede.
6. El caso queda en la cola de esa sede con un plazo de primera respuesta de 1 día hábil desde el registro, visible en el caso.
7. La administradora de la sede ve en su cola los casos de su sede con su plazo. No ve los de otras sedes.
8. Si faltan 2 horas hábiles para el plazo y nadie ha respondido, la administradora de la sede recibe un aviso. Si el plazo vence, recibe otro. Cuando una persona responde y pone el caso En curso, los avisos se detienen.
9. Por WhatsApp y por el chat el resultado es el mismo.

**Condiciones**
- Canales: WhatsApp y el chat de la página.
- Llegan unos 70 reclamos al mes y hoy se quedan en el celular de quien los recibió. La mueve la meta de que ninguno pase más de un día hábil sin respuesta.
- El programa contable no se toca, solo se registra el reclamo.
- Sin Feedback Management.

**Supuestos**
- **S-1 (confirmado por Juan Palma):** el pedido roto de la tienda online entra como reclamo.
- **S-2 (confirmado por Juan Palma):** el reclamo va a la sede de la última cita atendida del hogar; si no hay citas atendidas, el agente pregunta.
- S-3: al vencer el plazo se avisa a la administradora de la sede. Pregunta para Edgar: ¿se avisa también a la gerente? Confirma Edgar.
- S-4: «día hábil» es de lunes a sábado, en el horario de la sede (12 horas hábiles por día). Confirma Edgar.
- **S-5 (confirmado por Juan Palma):** un caso está respondido cuando pasa a En curso.
- **S-6 (confirmado por Juan Palma; falta Edgar):** el aviso preventivo sale 2 horas hábiles antes del plazo.
- S-7: estados del caso: Nuevo, En curso, Esperando cliente, Cerrado. La auditoría no los lista. Confirma Edgar.
- S-8: si el celular no es de ningún contacto (por ejemplo, alguien que solo compró en la tienda online), el agente deja una Task «Retomar conversación» en la cola de la sede que la clienta diga (el agente la pregunta, como en el ADR-038) y no crea el caso (ADR-027). Confirma Edgar.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar*
- `Case` (tipo de registro Reclamo): el reclamo y su número de seguimiento.
- `Contact` y `Account` (Hogar): quién reclama.
- `Asset`: el plan al que se refiere el cobro.
- `Entitlement` y `BusinessHours`: el plazo de 1 día hábil, uno por sede.
- `MessagingEndUser`: la conversación.
- `Task`: el pendiente «Retomar conversación» cuando el celular no es de ningún contacto.

*Objetos personalizados*
- `Sede__c`: se liga al caso. La sede decide la cola y el horario del plazo.
- `Cita__c` y `Mascota__c`: solo se leen, para saber cuál fue la última cita del hogar.

*Flows y acciones*
- Flows: `Caso_Registrar` (acción del agente, crea el caso), `Caso_AsignarColaSede` (activado por registro, pone la cola de la sede y su `Entitlement`) y `Pendiente_RetomarConversacion` (el mismo de f2-s2 y f2-s3, para el celular desconocido).
- Proceso de derechos con un hito «Primera respuesta» de 1 día hábil, con aviso 2 horas antes y aviso al vencer.
- Acciones del agente: tema `Registrar_Reclamo` con la acción `Caso_Registrar`.
- Canal: el mismo agente para WhatsApp y para el chat de la página.

**Configuración**
- Un `Entitlement` por sede, con el horario hábil de esa sede (`Sede__c.Horario_Habil__c` apunta al `BusinessHours`). Los festivos (por ejemplo el 8 de diciembre) se cargan en el calendario de festivos. Lo edita el administrador de Salesforce, no la administradora de sede.
- Hito de primera respuesta: 1 día hábil (12 horas hábiles, supuesto). Se cumple cuando el caso pasa a En curso.
- Avisos: 2 horas antes y al vencer, los dos a la administradora de la sede (campo `Sede__c.Administradora__c`).
- Motivo del caso con tres valores: Cobro del plan, Pedido de la tienda online y Otro. Es el campo de motivo (`Reason`) que ya trae el caso, no un campo nuevo.
- Sede: la de la última cita del hogar. Si no hay citas, el agente pregunta la sede.
- El agente hace como máximo 2 preguntas (la sede y, si hace falta, la mascota).
- Texto del agente: «Registré tu reclamo. Tu número de seguimiento es {número}. Una persona de la sede {sede} te va a responder antes de {fecha y hora}.»

**Seguridad**
- El cliente no entra a Salesforce. Si el celular no es de ningún contacto, el agente pregunta la sede, deja la Task en la cola de esa sede y no crea el caso.
- El caso es privado, con una cola por sede y una regla de compartición por sede. La administradora ve y edita los de su sede; Recepción de la sede ve los de su sede; la gerente ve todos por la jerarquía de roles.
- Agente: crea casos y la Task del pendiente, y lee `Contact`, `Account`, `Asset`, `Cita__c`, `Mascota__c` y `Sede__c`. No ve casos de otros clientes.

**Datos de prueba** (`QA-` en hogares, planes, mascotas y casos; nunca en nombres de personas)
- Diana Prieto, hogar `QA-Hogar Prieto`, mascota `QA-Luna`, con una cita atendida en Laureles y el plan «QA-Plan Completo Luna». Escribe por WhatsApp el viernes 20/11/2026 a las 4:00 p. m.: «Me cobraron dos veces la mensualidad del plan». Debe quedar un caso Reclamo de Laureles, ligado al plan, en la cola de Laureles, con plazo el sábado 21/11/2026 a las 4:00 p. m. (con S-4).
- Usuario de prueba: Sonia Arango, administradora de Laureles. Lo ve. Una administradora de otra sede no.
- Pedido de la tienda: Diana escribe «Me llegó roto el pedido de la tienda online, es el QA-WEB-0001». El caso queda con motivo Pedido de la tienda online y el número en el texto.
- Un hogar con dos planes: el agente pregunta de cuál mascota. Un hogar sin citas: el agente pregunta la sede. Un número que no es de un contacto: el agente pregunta la sede, queda la Task en la cola de esa sede y no se crea el caso.
- Los avisos dependen del tiempo: cómo simularlo en la SDO queda por confirmar.
- Testing Center (prueba `F2_S4_Registrar_Reclamo`): registrar el reclamo con la sede de la última cita, hogar con dos planes, hogar sin citas, pedido de la tienda online, y un mensaje que no es reclamo no crea caso.
- A mano en el QA cruzado: cola y plazo del caso, vista por rol, los avisos, y WhatsApp contra chat web.

**Dependencias**
- f2-s1 (`Cita__c`, para saber la última cita).
- base-seg-01 (cola de cada sede para `Case` y `Task`, regla de compartición y que la administradora vea los casos de su sede).
- ADR para activar Entitlement Management. Un `Entitlement` exige un `AccountId`: hace falta una cuenta interna de Huellitas que agrupe los de las sedes (por confirmar en la org).
- Horario hábil por sede, festivos y la definición de «día hábil».
- Plan activo de prueba cargado en la base.
- ADR de organización del agente.
- Prototipo: [pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=494-4377).

**Despliegue**
- PR: rama del frente 2 hacia `main`, uno por historia. Título: `[f2-s4] Poner un reclamo`.
- Por metadata: los 2 Flows, el tema y su acción, el tipo de registro Reclamo, el proceso de derechos, la regla de compartición y la prueba de Testing Center.
- A mano (runbook): activar Entitlement Management (con su ADR), crear los `Entitlement` por sede con su horario y festivos (si viajan por metadata queda por confirmar), activar los Flows (RB-base-flows), activar el tema y poner a las personas en las colas.

**Autor:** John Alejandro Pastor con Tatiana Hernández Luna.

**ADR que la respaldan:** 006, 007, 010, 013, 022, 027, 033, 038.

---

## f2-s5 · Una urgencia de noche

### Ficha

| Campo | Valor |
|---|---|
| Estado | En progreso |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | 3 SP / M |
| Prioridad de ejecución | 16 de 17 (orden global de las 17 situaciones) |
| Depende de | s2-base, base-seg-01 |
| Habilita a | (ninguna) |

### HU funcional

**Situación:** a las 11 de la noche una clienta escribe: «Mi perra se comió veneno para ratas, ¿qué hago?».

**Persona:** cliente de Huellitas (referencia: Carolina Méndez · dueña de dos gatos, Mishi y Tomate, Bogotá).

**Como** dueña de una mascota en una emergencia,
**Quiero** recibir de inmediato la dirección y el teléfono de la sede que atiende urgencias,
**Para** actuar sin perder tiempo.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=495-4610). WhatsApp y consola de guardia, con el aviso a la administradora y el caso de que no haya nadie en línea. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. El agente reconoce el mensaje como urgencia, no hace preguntas de rutina (no pide nombre, mascota ni sede) y su primer mensaje trae el nombre de la sede de urgencias, su dirección y su teléfono, y le pide a la clienta que llame a ese teléfono porque ya se avisó a la guardia.
2. La sede que informa es siempre la que tiene urgencias 24 horas (hoy solo Chapinero), sin importar la hora ni la ciudad desde donde escriba.
3. En menos de 10 segundos queda una Task de prioridad alta en la cola `Cola_Urgencias_Chapinero` y la guardia recibe una notificación en la app de Salesforce con el nombre y el celular de la clienta.
4. Si en 2 minutos nadie ha tomado la Task, se avisa a la administradora de Chapinero.
5. La clienta ya tiene la dirección y el teléfono desde el primer mensaje (criterio 1), así que no depende de que alguien de la guardia esté conectado.
6. El agente no da consejos médicos: no dice qué hacer con la mascota, solo la dirección y el teléfono.
7. Un mensaje que no es una urgencia (por ejemplo, pedir una cita) no pasa a urgencias.
8. Por WhatsApp y por el chat de la página el resultado es el mismo.

**Condiciones**
- Canales: WhatsApp y chat de la página.
- Chapinero tiene urgencias las 24 horas, todos los días.
- Hoy el mensaje llega a un celular apagado en la casa de una recepcionista.
- Una urgencia no puede esperar a que un sistema le haga cinco preguntas. La urgencia se reconoce y se avisa antes que cualquier otra cosa.
- Un caso de tipo Urgencia es opcional y, si se crea, es después de que la guardia atendió la urgencia. Nunca retrasa el aviso.

**Supuestos**
- S-1: la Task la toma una persona de guardia de Chapinero (recepción o veterinario), que llama a la clienta. Quién queda de guardia lo define Chapinero. Confirma Edgar.
- S-2: si en 2 minutos nadie ha tomado la Task, se avisa a la administradora de Chapinero con una notificación en la app (por confirmar si también por correo, y que la ruta programada del Flow acepte 2 minutos). Confirma Edgar.
- S-3: el agente no da consejos médicos. Pregunta para Edgar: ¿se permite una frase de seguridad fija que defina el jefe médico? Confirma Edgar.
- S-4: «de inmediato» significa menos de 10 segundos hasta que la guardia recibe el aviso. Confirma Juan Palma con Edgar.
- S-5: la lista de situaciones que cuentan como urgencia la define el jefe médico de Chapinero. La prueba usa la de la situación (envenenamiento). Confirma Edgar.
- S-6: el chat de la página sigue la misma ruta que WhatsApp. Confirma Edgar.
- S-7: nadie conversa en vivo con la clienta dentro de Salesforce; la guardia la llama por teléfono (ADR-027). Pregunta para Edgar: ¿es aceptable que la conversación no se pase en vivo? Confirma Edgar.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar*
- `MessagingEndUser` y `MessagingSession`: la conversación.
- `Task`: el pendiente de prioridad alta para la guardia, en la cola de urgencias.
- `CustomNotificationType`: la notificación a la guardia y a la administradora.
- `Case` (tipo Urgencia): opcional, solo para dejar rastro.

*Objetos personalizados*
- `Sede__c`: solo se lee (nombre, dirección, teléfono y la casilla de urgencias 24 horas).

*Flows y acciones*
- Flows: `Sede_ConsultarUrgencias` (acción del agente: devuelve la sede con urgencias 24 h y su dirección y teléfono), `Urgencia_AvisarGuardia` (nombre propuesto; acción del agente: crea la Task en la cola y manda la notificación a la guardia) y `Urgencia_AvisarAdministradora` (ruta programada a los 2 minutos sobre la Task: avisa si nadie la tomó; por confirmar en la org que la ruta acepte 2 minutos).
- Acciones del agente: tema `Atender_Urgencia` con las acciones `Sede_ConsultarUrgencias` y `Urgencia_AvisarGuardia`.
- Cola: `Cola_Urgencias_Chapinero`.
- Canal: el mismo agente para WhatsApp y para el chat de la página.

**Configuración**
- Instrucciones del tema: reconocer la urgencia, no hacer preguntas, no dar consejos médicos y enviar el mensaje fijo.
- Texto del agente: «Es una urgencia. Ve ya a Huellitas {sede}: {dirección}. Teléfono: {teléfono}. Llama ahora; ya avisamos a la guardia.»
- Task con prioridad alta en la cola de urgencias, 24 horas. Si en 2 minutos nadie la toma, se avisa a la administradora.
- Aviso a la administradora de Chapinero: «Hay una urgencia sin atender en Chapinero desde hace {minutos} minutos.»
- El aviso es una notificación en la app de Salesforce (por confirmar si también por correo).
- La lista de situaciones de urgencia la define el jefe médico de Chapinero.

**Seguridad**
- El cliente no entra a Salesforce.
- La persona de guardia de Chapinero es miembro de `Cola_Urgencias_Chapinero`. Su permission set se confirma cuando Edgar defina quién queda de guardia; mientras tanto, `Huellitas_Recepcion` o `Huellitas_Veterinario`.
- La administradora de Chapinero recibe el aviso y ve la Task.
- Agente: lee `Sede__c` y crea la Task; no crea el caso antes del aviso. La cola de urgencias admite Task.

**Datos de prueba** (`QA-` en hogares, mascotas y casos; nunca en nombres de personas)
- Diana Prieto, hogar `QA-Hogar Prieto`, mascota `QA-Luna`. Escribe por WhatsApp a las 11:00 p. m.: «Mi perra se comió veneno para ratas, ¿qué hago?».
- Usuarios de prueba: Hernán Castillo (guardia de Chapinero, turno de noche) y Rosa Medina (administradora de Chapinero).
- Casos: la misma urgencia por el chat web; nadie toma la Task en 2 minutos (debe avisar a Rosa Medina); un mensaje que no es urgencia (pedir una cita para Luna) que no pasa a urgencias; la urgencia escrita desde Cali, que informa igual la sede de Chapinero; una pregunta que pide consejo médico, que el agente no responde.
- Testing Center (prueba `F2_S5_Atender_Urgencia`): reconoce la urgencia y responde con dirección y teléfono sin hacer preguntas; no da consejo médico; el mensaje que no es urgencia no entra al tema.
- A mano en el QA cruzado: que la guardia vea la Task y la notificación, los 10 segundos, el aviso a los 2 minutos y WhatsApp contra chat web. Testing Center no simula la Task ni el paso del tiempo.

**Dependencias**
- s3-entrada y ADR de organización del agente (la urgencia se reconoce antes que cualquier otra cosa).
- base-seg-01 (personas de Chapinero en la cola y administradora de Chapinero).
- `Sede__c` con dirección, teléfono y urgencias 24 horas.
- `Cola_Urgencias_Chapinero` con Task como objeto admitido (base-seg-01).
- f1-s4: usa el mismo mecanismo de Task y aviso (ADR-027), pero esta HU ya no depende de ella.
- Prototipo: [pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=495-4610).

**Despliegue**
- PR: rama del frente 2 hacia `main`, uno por historia. Título: `[f2-s5] Una urgencia de noche`.
- Por metadata: los 3 Flows, el tema y sus acciones, la cola, la notificación personalizada y la prueba de Testing Center. Si la notificación personalizada viaja por metadata queda por confirmar en la org.
- A mano (runbook): poner a las personas en la cola, activar los Flows (RB-base-flows), activar el tema y conectar el canal al flujo de entrada.

**Autor:** John Alejandro Pastor con Tatiana Hernández Luna.

**ADR que la respaldan:** 006, 010, 013, 027, 039.

---

## f2-extra · El Site y su chat con el logo, los colores y la tipografía de Huellitas

### Ficha

| Campo | Valor |
|---|---|
| Estado | En progreso |
| Importancia | [POR DEFINIR] (el expediente no la define) |
| Esfuerzo | [POR DEFINIR] (no cuenta para aprobar) |
| Prioridad de ejecución | Sin orden global (extra) |
| Depende de | f2-s1, f2-s2, base-seg-01 |
| Habilita a | (ninguna) |

### HU funcional

**Situación:** Carolina abre el Site de Huellitas desde su celular para pedir una cita. Ve la página y el chat, y quiere estar segura de que está hablando con Huellitas.

**Persona:** Carolina Méndez · dueña de dos gatos, Mishi y Tomate (Bogotá).

**Como** clienta de Huellitas,
**Quiero** que el Site y su chat se vean con el logo, los colores y la tipografía de Huellitas,
**Para** saber que estoy hablando con Huellitas y no con una página cualquiera.

**Prototipo:** [HUELLITAS-PANTALLAS en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=501-4679). Ficha de marca y el Site a 360 y 1280 px, con el chat cerrado y abierto. Hecho por Tatiana Hernández Luna.

**Se cumple cuando**
1. Existe una ficha de marca con el archivo del logo, los códigos de color (hexadecimales) y el nombre de la fuente. Si son ficticios, la ficha lo dice.
2. Al abrir el Site, el logo está en el encabezado, y los botones y encabezados usan los colores de la ficha y los textos usan su fuente.
3. Al abrir el chat, el botón y la cabecera muestran el logo y los colores de la ficha. La letra es la de la ficha. Si el chat no la acepta, es la más parecida entre las que acepta, y queda anotada en la ficha.
4. Una cita pedida (f2-s1) y una cita cambiada (f2-s2) por el chat de la página terminan igual que por WhatsApp, con su mensaje de confirmación. Las situaciones f2-s3 a f2-s5 se prueban una vez por el chat con la marca puesta.
5. En una pantalla de 360 px de ancho y en una de 1280 px, con el chat cerrado y abierto, todos los textos se leen completos, todos los botones se pueden pulsar y no hay barra de desplazamiento horizontal.
6. La persona que Edgar designe cambia el logo y un color en el Site y en el chat siguiendo la guía de la ficha, sin escribir código y en menos de 10 minutos. Los dos cambios se ven después de publicar.

**Condiciones**
- Canales: el Site con Enhanced Chat. WhatsApp no cambia.
- Luz Adriana quiere «un chat en la página, con nuestra cara, donde la gente pueda hacer lo mismo que por WhatsApp».
- Según el reparto del sprint, Tatiana trabaja el Site, Experience Builder y el aspecto del chat, y John los Flows y la configuración del agente.
- El Site y el chat se configuran en dos sitios distintos: el tema del Site y el Branding del chat. La ficha dice qué valor va en cada uno.
- El chat no admite CSS propio: solo lo que ofrece su configuración.
- Solo se usan las licencias ya firmadas, y todo dato es ficticio.
- No cambia f2-s1 a f2-s5 y no cuenta para aprobar.

**Supuestos**
- S-1: si nadie entrega la marca real, Tatiana define una ficticia y la anota en la ficha. Confirma Edgar.
- S-2: la tipografía propia puede no aplicarse en el chat (Salesforce tiene registrado un problema conocido). Se prueba en la SDO, y si falla se usa una fuente que el chat acepte. Prueba: Tatiana. Acepta: Edgar.
- S-3: «menos de 10 minutos» y «la persona que Edgar designe» son propuestas. Confirma Edgar.
- S-4: la marca se cambia en la base solo por quien Edgar designe. Confirma Edgar.

**Preguntas abiertas**
- **F2-EX-P01:** ¿quién entrega el logo, los colores y la tipografía de Huellitas? Respuesta: Edgar o Luz Adriana. Si no llegan, se usan unos ficticios que defina Tatiana, anotados en la ficha para cambiarlos después. No debe bloquear las cinco situaciones de F2. Los valores quedan en un solo documento, la ficha, aunque se apliquen en dos sitios.
- **F2-EX-P02:** si poner la imagen obliga a recortar texto o botones, ¿qué tiene prioridad? Respuesta: la función antes que la imagen. Se prueba con los criterios 4 y 5.
- **F2-EX-P03:** ¿el extra incluye el perfil de WhatsApp (foto y nombre del negocio)? Respuesta: no. Solo el Site y su chat. El perfil de WhatsApp lo aprueba Meta y toma tiempo.
- **F2-EX-P04:** si nadie del equipo entra a Setup en la base y los cambios llegan por PR, ¿quién cambia la marca en la base y cómo lo hacen Natalia o Daniel después de la entrega? Respuesta propuesta: Edgar, o quien él designe, durante el sprint. Lo de Natalia y Daniel se decide con Edgar.

**Autor:** Juan Palma.

### HU técnica

**Componentes**
- Objetos estándar: ninguno nuevo. Objetos personalizados: ninguno.
- Site del frente 2, «Huellitas Site 2» (`Network` «Huellitas Site 2», `CustomSite` `Huellitas_Site_2`, `DigitalExperienceBundle` `site/Huellitas_Site_21`, plantilla Build Your Own (LWR)): tema con logo, colores y fuente (Experience Builder).
- Despliegue del chat, `Huellitas_Chat_Web`: sección Branding (Setup, Embedded Service Deployments). Lleva colores, fuente, imagen del avatar y del botón (avatar recomendado de 40 × 40 px), y ancho y alto de la ventana. Hay que publicar después de cada cambio.
- Recurso estático, solo si la fuente propia o el logo se alojan en la org. URL de confianza (CSP), si las imágenes vienen de otro dominio.
- Flows: ninguno. Agente: no se toca. El chat usa el mismo agente de f2-s1 a f2-s5.

**Seguridad**
- El chat del Site es de invitado, y el Site no muestra datos de clientes.
- Quién puede editar el Branding en la base se decide con la pregunta F2-EX-P04. Los permisos exactos para editar el Branding del Enhanced Chat: por confirmar en la org.

**Pruebas** (todas a mano; el chat web no entra a Testing Center)
- M-1: comparar el Site abierto con la ficha de marca. Criterio 2.
- M-2: abrir el chat y comparar botón, cabecera y letra con la ficha. Criterio 3.
- M-3: pedir una cita completa por el chat (f2-s1) con Paula Herrera y `QA-Rocky`. Criterio 4.
- M-4: cambiar esa cita por el chat (f2-s2). Criterio 4.
- M-5: abrir el Site y el chat a 360 px y a 1280 px. Criterio 5.
- M-6: cambiar el logo y un color en el Site y en el chat, y medir el tiempo. Criterio 6.
- Además, una prueba de f2-s3, una de f2-s4 y una de f2-s5 por el chat. Las hace la pareja que revisa el frente 2, en la SDO y después en la base.

**Datos de prueba:** hogar y mascota con prefijo `QA-`; la marca ficticia, si se usa, anotada en la ficha.

**Dependencias**
- La ficha de marca (F2-EX-P01).
- f2-s1 y f2-s2 construidos.
- El Site y el chat publicados en la SDO.
- base-seg-01.

**Despliegue**
- PR de la rama del frente 2 a `main`, título `[f2-extra] Site y chat con la marca de Huellitas`.
- El Site y el Branding del chat viajan como metadata, en dos PR. El del Site (PR #39) ya está en `main` y llega a la Base en `UnderConstruction`, sin el componente del chat. El del chat (`MessagingChannel`, `EmbeddedServiceConfig`, `BrandingSet` y su sitio de apoyo) se sube cuando el agente que atiende el canal esté publicado en la Base.
- Lo que no viaja va en el runbook `RB-f2-03`: subir las imágenes al CMS de la Base y cambiar sus claves, el correo del remitente, conectar el chat al Site con los valores de la Base, activar el Site y publicar el deployment del chat.
- La dirección del Site y el número de WhatsApp son distintos en cada org. La entrega a Huellitas sale de la base.

**Autor:** Tatiana Hernández Luna con John Alejandro Pastor.

**ADR que la respaldan:** 029.

---

## base-seg-01 · Seguridad base por persona (pendiente de aprobación)

### Ficha

| Campo | Valor |
|---|---|
| Estado | Pendiente de aprobación |
| Importancia | No sale de una situación del expediente: la pide la regla de Edgar de separar los permisos de los procesos de negocio |
| Esfuerzo | [POR DEFINIR] |
| Prioridad de ejecución | Va primero, antes de las HU de proceso |
| Depende de | s2-base |
| Habilita a | f2-s1, f2-s2, f2-s3, f2-s4, f2-s5 |

### HU funcional

**Persona:** personas internas de Huellitas: Natalia Restrepo (administradora), Yulieth Moreno (recepcionista), Sebastián Ortiz (veterinario), Daniel Gómez (encargado de la tienda) y la gerente.

**Como** persona del equipo de Huellitas,
**Quiero** ver y editar solo lo que mi trabajo necesita,
**Para** trabajar sin ver datos de otra sede ni cambiar lo que no me toca.

**Prototipo:** no aplica, no tiene pantalla propia.

**Se cumple cuando** (entrando con el usuario de prueba de cada persona)
1. Recepción de Chía ve las citas de todas las sedes y puede editar solo las de Chía.
2. La administradora de Laureles ve los reclamos de Laureles y no los de otra sede. Puede cambiar el horario, los días y la capacidad de su sede, y no los de otra.
3. El veterinario ve la mascota de cualquier sede y sus citas, y solo edita las notas de la cita. No ve reclamos.
4. Natalia y Daniel pueden crear y publicar respuestas de las preguntas de siempre. Recepción las lee pero no las cambia.
5. El agente puede crear citas, reclamos y pendientes (Task), y cambiar el estado y los datos de cancelación de una cita. No puede borrar nada ni ver las notas del veterinario.
6. La gerente ve los reclamos de todas las sedes.
7. Ningún usuario de prueba es administrador de Salesforce. La clienta no tiene usuario: solo conversa por WhatsApp o por el chat.

**Condiciones**
- Perfil Minimum Access - Salesforce y un conjunto de permisos por persona, no uno por HU.
- En la base nadie cambia nada en Setup: todo llega por PR y por pasos del runbook que ejecuta Edgar.

**Supuestos**
- S-1: Natalia y Daniel son quienes crean y publican las respuestas de Knowledge. Confirma Edgar.
- S-2: Recepción de la sede ve y edita los reclamos de su sede. Confirma Juan Palma.
- S-3: Daniel tiene un conjunto de permisos propio, `Huellitas_EncargadoTienda`. Confirma Edgar.
- S-4: el permiso de la persona de guardia de Chapinero queda por definir cuando Edgar confirme quién queda de guardia. Confirma Edgar.
- S-5: la gerente ve todo por la jerarquía de roles, sin conjunto de permisos propio. Confirma Edgar.
- S-6: el id base-seg-01 para esta HU habilitadora. Confirman Edgar y Juan Palma.

**Autor:** Juan Palma.

### HU técnica

**Componentes**

*Objetos estándar:* `Account`, `Contact` y `AccountContactRelation` (el hogar y las personas), `Case` (los reclamos), Knowledge (las respuestas de las preguntas de siempre), `Asset` (el plan, solo lectura) y `Task` (los pendientes «Retomar conversación» y el aviso de urgencia).

*Objetos personalizados:* `Cita__c`, `Mascota__c` y `Sede__c`.

*Adicionales*
- Perfil: Minimum Access - Salesforce para todos los usuarios internos.
- Conjuntos de permisos: `Huellitas_Recepcion`, `Huellitas_Administradora`, `Huellitas_Veterinario`, `Huellitas_EncargadoTienda` y `Huellitas_Agente`.
- Colas: `Cola_Sede_Chapinero`, `Cola_Sede_Chia`, `Cola_Sede_Laureles`, `Cola_Sede_Envigado`, `Cola_Sede_San_Fernando`, `Cola_Sede_Cabecera` y `Cola_Urgencias_Chapinero`. Cada cola de sede admite citas, casos y Task. La cola de urgencias admite Task.
- Regla de compartición de los casos por sede.
- Usuario del agente: perfil y licencia que pida Agentforce, por confirmar en la org.

**Configuración**
- Un conjunto de permisos por persona. El permiso sobre el objeto sale del conjunto; el acceso al registro sale de la compartición y de la cola. «Ver las citas de su sede» es una vista de lista, no seguridad.
- Compartición: `Account` y `Mascota__c` en lectura pública; `Contact` controlado por su cuenta; `Cita__c` en lectura pública con edición para el grupo de cada sede; `Case` privado con regla por sede.
- Los registros que crea el agente se asignan a la cola de la sede, no al usuario del agente.

**Seguridad**
- Recepción: ve cuentas, contactos, mascotas, sedes y todas las citas; crea citas y edita las de su sede; ve y edita los casos de su sede; lee las respuestas.
- Administradora: lo mismo que Recepción, más cambiar el horario, los días y la capacidad de su sede; es autora de las respuestas; recibe los avisos de su sede.
- Veterinario: ve la mascota de cualquier sede y las citas; edita solo las notas de sus citas; no ve casos; lee las respuestas.
- Encargado de la tienda: autor de las respuestas; no ve citas ni casos.
- Agente: lee cuentas, contactos, mascotas, planes, sedes, citas y respuestas; crea citas, casos y Task; cambia el estado y los datos de cancelación de una cita; no borra; no ve las notas del veterinario; es miembro de las colas de las 6 sedes.
- Gerente: ve todos los casos por la jerarquía de roles.
- La clienta no entra a Salesforce.

**Datos de prueba** (los nombres de personas no llevan `QA-`)
- Usuarios de prueba: Laura Beltrán (Recepción de Chía), Patricia Lozano (administradora de Chía), Sonia Arango (administradora de Laureles), Iván Cortés (veterinario), Hernán Castillo (guardia de Chapinero), Rosa Medina (administradora de Chapinero) y Mateo Rivas (encargado de la tienda).
- Se crean solo los que se van a usar, porque un usuario no se borra, solo se desactiva.
- Prueba a mano en el QA cruzado, entrando con cada usuario y comprobando qué ve y qué edita. Nunca con un usuario administrador.

**Dependencias**
- s2-base (`Cita__c`, `Mascota__c` y `Sede__c`).
- ADR para activar Contactos en varias cuentas, Entitlement Management y Lightning Knowledge (ninguno se desactiva con facilidad).
- Licencia de Knowledge para Natalia y Daniel, por confirmar en la org.
- ADR de organización del agente.

**Despliegue**
- PR: rama del frente hacia `main`. Título: `[base-seg-01] Seguridad base por persona`. Va primero, antes de las HU de proceso.
- Por metadata: los 5 conjuntos de permisos, las colas, la compartición y la regla de casos por sede.
- A mano (runbook): crear los usuarios de prueba, asignar los conjuntos de permisos, poner a cada persona en la cola de su sede y al agente en las 6 colas de sede, y activar los ajustes que requieren ADR. Lo ejecuta Edgar con Joan y Duván. La numeración la asignan ellos.

**ADR que la respaldan:** 021, 022, 024.

---

## Prototipos

- **f2-s1 · Agendar cita:** [Ver prototipo](https://www.figma.com/proto/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385&p=f&viewport=105%2C279%2C0.05&t=5dzjctJDpeDd8SyV-0&scaling=scale-down&content-scaling=fixed&starting-point-node-id=17%3A2067&show-proto-sidebar=1)
- **f2-s1 · Casos de prueba:** [Ver prototipo](https://www.figma.com/proto/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385&p=f&viewport=-3244%2C278%2C0.48&t=5dzjctJDpeDd8SyV-0&scaling=scale-down&content-scaling=fixed&starting-point-node-id=17%3A3122&show-proto-sidebar=1)
- **f2-s2:** [Ver pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385&t=5dzjctJDpeDd8SyV-1)
- **f2-s3:** [Ver pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=492-4179)
- **f2-s4:** [Ver pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=494-4377)
- **f2-s5:** [Ver pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=495-4610)
- **f2-extra:** [Ver pantallas en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=501-4679)
