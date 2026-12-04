# HU - F1 - SALES · PM - Juan Palma
Equipo: @Juan Palma - @Juan Enrique Rozo

# f1-s1 · Cotizar un plan a cualquier hora

- Estado: Prototipada (pantalla en Figma) · falta Validada
- Esfuerzo: 8 / XL
- Orden de ejecución: 2 de 17
- Prioridad: Relevante: de ella dependen f1-s2, f1-s3 y f1-s4
- Entra en: Semana 2
- Depende de: s2-base (catálogo `Product2`, `Pricebook2`, `PricebookEntry`), base-seg-01
- Nube posible: Sales Cloud · Digital Engagement (WhatsApp) · Agentforce


---

## HU funcional

**ID:** f1-s1

### Contexto

Cada mes escriben unas 300 personas que todavía no son clientes preguntando por un plan, y Huellitas cierra unas 25. Casi un tercio escribe después de las 7 p. m., cuando no hay nadie que conteste, y la respuesta llega a la mañana siguiente, si llega. La meta de Luz Adriana es responder en menos de 5 minutos a cualquier hora, para pasar de 25 a 45 planes nuevos al mes.

Esta es la primera pieza del recorrido de quien aún no es cliente: **cotiza** (f1-s1), después puede **dejar sus datos** (f1-s2), **pedir hablar con una persona** (f1-s4) o, si es una empresa, **pedir un convenio** (f1-s3). Esta HU solo cotiza: no registra a nadie.

Los tres planes por mascota son Esencial a $49.900 al mes (consultas generales y vacunas del año), Completo a $89.900 (además desparasitación, exámenes de laboratorio básicos y 20 % en cirugías) y Senior a $119.900 (para perros y gatos de 8 años o más). Desde la segunda mascota el plan tiene 15 % de descuento, siempre.

### Situación

Una persona que nunca ha sido cliente escribe por WhatsApp a las 9 de la noche preguntando cuánto cuesta el plan para dos gatos.

### Persona

Persona interesada que aún no es cliente.

### Historia

- **Como** persona que aún no es cliente de Huellitas
- **Quiero** preguntar por WhatsApp cuánto cuesta el plan para mis dos gatos
- **Para** decidir sin esperar a que alguien llegue en la mañana

### Secuencia de navegación

Lunes, 9:00 p. m. La persona escribe primero, así que no hay plantilla de WhatsApp.

- Paso 1 · Quién: Valeria · Dónde: WhatsApp de Huellitas · Qué hace o ve: Escribe: «¿Cuánto cuesta el plan para dos gatos?»
- Paso 2 · Quién: Agente · Dónde: La misma conversación · Qué hace o ve: Confirma que son dos mascotas. Si ella no lo dijo, pregunta: «¿Para cuántas mascotas quieres cotizar?»
- Paso 3 · Quién: Agente · Dónde: La misma conversación · Qué hace o ve: En el momento responde con los tres planes: precio por mascota, el de la segunda ya con el 15 % de descuento, y el total mensual. Debajo de Senior, la nota «Aplica desde los 8 años». Al final: «Cotización informativa. No activa un plan ni registra una inscripción»
- Paso 4 · Quién: Agente · Dónde: La misma conversación · Qué hace o ve: Si Valeria no dijo las edades, le pregunta: «¿Qué edad tiene cada gato? Así te digo si Senior aplica». Responder es opcional y no frena la cotización
- Paso 5 · Quién: Agente · Dónde: La misma conversación · Qué hace o ve: Pregunta: «¿Quieres que un asesor de tu ciudad te contacte para continuar?» con los botones «Sí, quiero que me contacten» y «Solo quería cotizar»
- Paso 6a · Quién: Valeria · Dónde: La misma conversación · Qué hace o ve: Si elige «Sí», la conversación sigue en f1-s2 (aviso de datos, ciudad y asesor)
- Paso 6b · Quién: Valeria · Dónde: La misma conversación · Qué hace o ve: Si elige «Solo quería cotizar», la conversación termina y no queda ningún registro


### Criterios de aceptación

Se cumple cuando:

1. Recibe en el momento (en menos de 1 minuto, S-3), a cualquier hora, las opciones Esencial, Completo y Senior con el precio mensual de cada plan por mascota.
2. Senior aparece siempre con la nota «Aplica desde los 8 años». Si dio las edades, la nota dice si sus mascotas cumplen.
3. El precio de la segunda mascota ya trae el 15 % de descuento, y ve el total mensual de cada plan para sus dos gatos.
4. Si no dijo cuántas mascotas son, el agente se lo pregunta antes de cotizar.
5. Si un plan no tiene precio disponible, el agente lo dice solo de ese plan, muestra los otros y ofrece un asesor. Nunca muestra un total aproximado.
6. La cotización no pide documento ni datos personales, y no crea ningún registro de cliente.
7. Si la persona cambia el número de mascotas, el agente recalcula.
8. Cuando Natalia o Daniel cambian un precio, la siguiente cotización muestra el precio nuevo, sin que nadie despliegue ni programe nada.
9. A las 9 p. m. y a cualquier otra hora, el resultado es el mismo.

No tuvo que esperar a que alguien llegara en la mañana.

### Condiciones

- Canal: solo WhatsApp.
- Planes por mascota: Esencial $49.900, Completo $89.900 y Senior $119.900 al mes. Desde la segunda mascota, 15 % de descuento, siempre.
- Casi un tercio de quienes preguntan escribe después de las 7 p. m.
- La mueve la meta de responder en menos de 5 minutos a cualquier hora.

### Supuestos

- **S-1:** el agente solo cotiza. Si la persona muestra interés, le pide nombre, celular y ciudad con el aviso de tratamiento de datos (Ley 1581), y deja esos datos al asesor (f1-s2). Confirma Juan Palma.
- **S-2 (confirmado por Edgar Mora):** los 8 años son la edad mínima para acceder al plan Senior, no una obligación. Quien tenga una mascota mayor puede elegir Esencial o Completo. Se mantienen las 3 opciones, con la nota de elegibilidad en Senior.
- **S-3:** «en el momento» significa menos de 1 minuto desde que la persona escribe. Confirma Juan Palma.
- **S-4:** el corte de Senior es «8 años o más». Pendiente: Edgar confirma si es «≥ 8» o «> 8».
- **S-5:** si las mascotas quedan en planes distintos, el descuento se aplica a la de menor precio. Confirma Edgar. No bloquea.
- **S-6:** si una mascota tiene menos de 8 años y otra 8 o más, el agente no calcula un total de Senior y deja la combinación de planes al asesor. Confirma Edgar.
- **S-7:** la historia no define un máximo de mascotas, así que no se fija. Confirma Juan Palma.

### Prototipo

Un solo chat de WhatsApp en dos tramos con f1-s2 (cotización a las 9 de la noche y luego la ciudad).
Hecho por: Tatiana Hernández Luna.
[Pantalla en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385&t=5dzjctJDpeDd8SyV-1)

**Autor:** Juan Palma

---

## HU técnica

**ID:** f1-s1 · **Autor:** Juan Enrique Rozo con Juan Palma · **Responsable de construcción:** Juan Palma y Juan Enrique Rozo

### Alcance

- Entra: Tema del agente «Cotización de planes» · No entra: Crear `Lead`, `Account`, `Contact`, `Mascota__c` o `Asset` (es f1-s2)
- Entra: Flow «Cotizar planes» que calcula el precio · No entra: Inscribir, cobrar o activar un plan
- Entra: Catálogo de 3 planes con su precio · No entra: Combinar planes distintos para varias mascotas (S-6)
- Entra: Cambio de precio por Natalia o Daniel sin programador · No entra: Un objeto o metadata personalizado de reglas comerciales


### Recorrido de la HU funcional a los componentes

- Paso funcional: 1 · Valeria escribe · Componente que lo atiende: Canal WhatsApp de Digital Engagement → `MessagingSession`
- Paso funcional: 2 · Confirma el número de mascotas · Componente que lo atiende: Tema del agente «Cotización de planes»
- Paso funcional: 3 · Responde con los tres planes · Componente que lo atiende: Acción «Cotizar planes» (Flow) → `Product2`, `PricebookEntry`
- Paso funcional: 4 · Pregunta las edades · Componente que lo atiende: Tema del agente (entrada opcional del Flow)
- Paso funcional: 5 · Ofrece un asesor · Componente que lo atiende: Tema del agente; el paso 6a lo recibe f1-s2


### Componentes

**Agente**

- El agente que defina el ADR de organización del agente (subagente del frente 1 en la opción A, o agente del frente 1 en la B). Esta HU no asume cuál.
- Tema «Cotización de planes y captura de prospectos» (nombre técnico `Cotizacion_Planes`). Reconoce la intención de cotizar y pide solo lo necesario. El agente no inventa ni memoriza precios: siempre llama a la acción.
- Acción «Cotizar planes»: el Flow de abajo.
- Canal: WhatsApp mediante Digital Engagement, en la sesión que inició la persona.

**Catálogo y precios**

- `Product2`: un registro por plan (Esencial, Completo y Senior), con `Family = Plan` e `IsActive = true`.
- `Pricebook2` estándar (`IsStandard = true`) y una `PricebookEntry` vigente por plan (`IsActive = true`). Salesforce no permite dos entradas del mismo producto en la misma lista, así que hay una sola vigente por plan.
- El precio mensual por mascota es `PricebookEntry.UnitPrice`.

**Flow autolanzado «Cotizar planes» (acción invocable)**

- Entrada: `numero_mascotas` · Tipo: Número entero positivo · Obligatoria: Sí
- Entrada: `edades` · Tipo: Colección de números (años) · Obligatoria: No


- Salida por plan: `precio_primera` · Contenido: Precio de la primera mascota
- Salida por plan: `precio_adicional` · Contenido: `ROUND(UnitPrice × 0,85; 0)`, desde la segunda mascota, inclusive
- Salida por plan: `total_mensual` · Contenido: Suma para todas las mascotas del plan
- Salida por plan: `estado` · Contenido: `cotizacion_calculada`, `precio_no_disponible` o `error`
- Salida por plan: `nota_senior` · Contenido: Texto de elegibilidad (solo en Senior)


Reglas del Flow:

1. Esencial y Completo se cotizan siempre, para todas las mascotas.
2. Senior se muestra siempre con la nota «Aplica desde los 8 años».
3. Sin edades: Senior se cotiza para todas las mascotas y la nota dice «sujeto a la edad».
4. Con edades y todas con 8 años o más: Senior se cotiza para todas.
5. Con edades y alguna con menos de 8 años: Senior va con la nota y sin total, y el agente ofrece un asesor para combinar planes (S-6).
6. El corte es `edad >= 8` mientras Edgar no responda (S-4). Vive en el Flow, porque `Product2` no tiene un campo de edad mínima.
7. Si falta el `PricebookEntry` vigente de un plan (inexistente o inactivo), ese plan devuelve `precio_no_disponible`. No se reutiliza un precio anterior y los otros planes se calculan normal.
8. La edad es un dato de entrada: no se crea `Mascota__c` para quien aún no es cliente.

**Fuera de esta HU:** no se crea `Regla_Comercial__mdt`. El 15 % y la regla Senior son reglas del Flow. Si negocio exige editar el 15 % sin tocar el Flow, hace falta una ampliación del modelo aprobada.

### Revisión de seguridad y páginas

**Conjuntos de permisos** (definidos en base-seg-01; el acceso se concede aquí y nunca en el perfil)

- Conjunto: `Huellitas_Administradora` · Persona: Natalia · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura y edición de `UnitPrice` e `IsActive`
- Conjunto: `Huellitas_EncargadoTienda` · Persona: Daniel · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura y edición de `UnitPrice` e `IsActive`
- Conjunto: `Huellitas_AsesorPlanes` · Persona: Camilo, Paola · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura
- Conjunto: `Huellitas_AsesorConvenios` · Persona: Andrés Felipe · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura
- Conjunto: `Huellitas_Gerencia` · Persona: Luz Adriana · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura
- Conjunto: `Huellitas_Agente` · Persona: Usuario de ejecución del agente · `Product2`: Lectura · `Pricebook2`: Lectura · `PricebookEntry`: Lectura


- Se elimina el conjunto «Administración de precios»: la regla es un conjunto por persona, no uno por HU. El permiso de editar precios va en los dos conjuntos de Natalia y de Daniel. **S-8:** como `Huellitas_Administradora` es de todas las administradoras de sede, si solo Natalia y Daniel deben editar precios, Edgar decide si se separa. Confirma Edgar.
- Los campos obligatorios de los objetos estándar no llevan entradas de seguridad a nivel de campo.
- La persona interesada no necesita licencia ni acceso a Salesforce.
- La acción no crea `Lead` ni registros de cliente.

**Tipos de registro:** ninguno.

**Páginas Lightning**

- Qué: Página estándar de `Pricebook2` (sin personalizar) · Quién: Natalia y Daniel · Navegación: `Huellitas Consola` → Listas de precios → Lista de precios estándar → lista relacionada Productos → editar el precio


**Tipos Lightning del agente:** sin tipo personalizado. La acción usa los tipos de las variables del Flow (número, colección, texto) y la persona lee texto de WhatsApp. Por confirmar en la org si se necesita un tipo para la tabla comparativa.

### Configuración

- Natalia o el usuario autorizado de precios actualiza `PricebookEntry.UnitPrice` desde la interfaz. La siguiente ejecución del Flow toma el precio nuevo.
- Los tres `Product2` y sus `PricebookEntry` de la lista estándar se cargan como datos en cada org (paso RB); no son metadata.
- El descuento y la regla Senior se documentan como reglas del Flow.

### Datos de prueba

La interesada es «Valeria Prueba», que escribe a las 9:00 p. m. Mascotas: Mía y Nube, dos gatos.

- Caso: Dos gatos sin edad · Esperado: Esencial 49.900 + 42.415 = **92.315** · Completo 89.900 + 76.415 = **166.315** · Senior 119.900 + 101.915 = **221.815** con la nota «sujeto a la edad»
- Caso: Dos mascotas de 9 y 12 años · Esperado: Los tres planes. Senior 119.900 + 101.915 = **221.815**
- Caso: Una de 9 y otra de 5 años · Esperado: Esencial y Completo con total. Senior con la nota y sin total (S-6)
- Caso: Una mascota de 8 años exactos · Esperado: Se valida con la respuesta de Edgar (≥ o >)
- Caso: Completo pasa a 94.900 · Esperado: 94.900 + 80.665 = **175.565**
- Caso: `PricebookEntry` de Senior inactivo · Esperado: Senior devuelve `precio_no_disponible`; los otros dos se calculan normal
- Caso: Pregunta sin número de mascotas · Esperado: El agente pregunta cuántas son antes de cotizar


- Evidencia: conversación y captura de `PricebookEntry` antes y después del cambio.
- Testing Center: selección del tema, invocación de la acción y respuesta.
- A mano en el QA cruzado: la conversación real por WhatsApp a las 9:00 p. m. y el cambio de precio.

### Dependencias

- s2-base: modelo compartido de `Product2`, `Pricebook2` y `PricebookEntry`, y su seguridad.
- base-seg-01: conjuntos de permisos y usuario del agente.
- Canal de WhatsApp activo en la SDO y punto de entrada del agente (ADR de organización del agente).
- Respuesta de Edgar sobre ≥ / > 8 y sobre el descuento con planes distintos (no bloquea).

### Despliegue

- **Metadata por PR:** Flow «Cotizar planes», configuración del agente, tema y acción, y los permisos de lectura y edición de precios dentro de los conjuntos de base-seg-01.
- **Datos por runbook:** `Product2` y `PricebookEntry` de la lista estándar en cada org (RB-f1-01).
- Los Flows se despliegan inactivos y se activan con RB-base-flows.

### Insumos para el prototipo (UX)

*Se borran después de la aprobación de UX.*

1. **Estados exactos:** la cotización es una respuesta conversacional y no crea ningún registro. Resultado de la acción: `cotizacion_calculada`, `precio_no_disponible` o `error`. Sin edades, Senior se muestra con la nota «sujeto a la edad». Si falta el precio de un plan, se informa solo de ese plan y se ofrece un asesor.
2. **Campos en pantalla:** resumen (cantidad de mascotas, plan, precio por mascota, descuento aplicado, total mensual), tabla comparativa (plan, precio de la primera, precio de la adicional, total mensual), moneda COP sin decimales y con separador de miles, y la nota «Cotización informativa. No activa un plan ni registra una inscripción». No mostrar campos de Salesforce, nombres de API ni identificadores, ni un número de celular completo.
3. **Qué hace cada rol:** la persona interesada conversa y no entra a Salesforce. El agente consulta y calcula. Natalia y Daniel administran los precios. El asesor recibe al prospecto después, por f1-s2. No dibujar: formulario de inscripción, pago, creación de mascota ni contratación.
4. **Datos con nombres:** Valeria Prueba, con Mía y Nube. Catálogo y totales como en los datos de prueba (92.315, 166.315, 221.815 y 175.565).
5. **Reglas con números:** $49.900, $89.900 y $119.900; 15 % desde la segunda mascota; `ROUND(precio × 0,85; 0)`; Senior desde 8 años (a confirmar); respuesta en menos de 1 minuto; la meta general es menos de 5 minutos.
6. **Dependencias (no dibujar):** f1-s2, canal de WhatsApp, catálogo de la SDO, respuesta de Edgar.
7. **Botones y textos:**
   - «¿Para cuántas mascotas quieres cotizar?»
   - «¿Qué edad tiene cada gato? Así te digo si Senior aplica»
   - «¿Quieres que un asesor de tu ciudad te contacte para continuar?» con «Sí, quiero que me contacten» y «Solo quería cotizar»
   - Sin precio: «No pude consultar el precio vigente de ese plan en este momento. Puedo dejar tu consulta para que un asesor te ayude»
   - No dibujar «Contratar», «Pagar» ni «Activar plan».
8. **Estados por pantalla:** cargando «Un momento, estoy consultando los precios vigentes…». Error general «No pude calcular la cotización ahora. Inténtalo de nuevo en unos minutos». Precio faltante «No tengo un precio vigente para este plan en este momento». Sin edades no es un error: es una aclaración. No hay estado vacío.


---

# f1-s2 · Quedar en manos del asesor de su ciudad

- Estado: Prototipada (pantalla en Figma) · falta Validada
- Esfuerzo: 3 / M
- Orden de ejecución: 8 de 17
- Prioridad: Relevante: de ella dependen f1-s3, f1-s4 y f1-extra
- Entra en: Semana 3
- Depende de: f1-s1 (tema compartido), s2-base, base-seg-01, ADR-F1-08 (días hábiles)
- Nube posible: Sales Cloud · Digital Engagement · Agentforce · Data Protection and Privacy


---

## HU funcional

**ID:** f1-s2

### Contexto

Hoy lo que preguntan los interesados queda en el chat del celular de turno. Si vuelven una semana después, nadie sabe qué se les dijo. Paola atiende a los interesados de Bogotá y Chía, y Camilo a los de Medellín y Envigado. Los de Cali y Bucaramanga se reparten según quién esté libre. La meta de Luz Adriana es que, al otro día, un asesor ya tenga los datos de quien preguntó, para pasar de 25 a 45 planes nuevos al mes.

Esta HU continúa la conversación de f1-s1: la persona ya cotizó y ahora dice que le interesa un plan. Es también la HU que registra a la persona, con su autorización (Ley 1581 de 2012), y de la que dependen f1-s3 (empresas) y f1-s4 (hablar con una persona).

### Situación

La misma persona dice que le interesa el plan Completo y que vive en Envigado.

### Persona

Persona interesada de Envigado (la misma de f1-s1). La atiende Camilo, asesor de Medellín y Envigado.

### Historia

- **Como** persona interesada en el plan Completo que vive en Envigado
- **Quiero** que el asesor de mi ciudad ya tenga mis datos y lo que pregunté
- **Para** no repetir lo que ya dije

### Secuencia de navegación

**Parte A · Lunes, 9:00 p. m., por WhatsApp** (el mismo chat de f1-s1)

- Paso 1 · Quién: Valeria · Dónde: WhatsApp · Qué hace o ve: Escribe: «Me interesa el plan Completo, vivo en Envigado»
- Paso 2 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Muestra el aviso corto de tratamiento de datos (texto aprobado por Huellitas) con los botones «Acepto» y «No acepto»
- Paso 3 · Quién: Valeria · Dónde: WhatsApp · Qué hace o ve: Pulsa «Acepto»
- Paso 4 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Pide lo que falta: nombre y, si no lo dijo, la ciudad. El celular lo toma de la conversación
- Paso 5 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Confirma: «Listo, registré tus datos y tu consulta. El equipo de Envigado podrá continuar contigo»


**Parte B · Día hábil siguiente, en la consola**

- Paso 6 · Quién: Camilo · Dónde: `Huellitas Consola` · Qué hace o ve: Abre la aplicación y entra a la pestaña Interesados
- Paso 7 · Quién: Camilo · Dónde: Pestaña Interesados · Qué hace o ve: Abre la lista «Interesados – Medellín/Envigado» y ve a Valeria: ciudad, plan Completo, 2 mascotas, resumen de lo que preguntó y la hora del último mensaje
- Paso 8 · Quién: Camilo · Dónde: Página del interesado · Qué hace o ve: Ve el detalle, la conversación completa (sesiones de mensajería) y la tarea «Contactar interesado de Envigado» con vencimiento hoy
- Paso 9 · Quién: Camilo · Dónde: Teléfono · Qué hace o ve: La llama. No le pide nada de lo que ya dijo


### Criterios de aceptación

Se cumple cuando:

1. Cuando la persona dice que le interesa el plan Completo y que vive en Envigado, el agente le muestra un aviso corto de tratamiento de datos (Ley 1581) y ella lo acepta en el chat antes de que la registren.
2. Después del aviso, el agente le pide solo los datos que faltan: nombre y ciudad. El celular lo toma de la conversación.
3. Al día siguiente hábil, el asesor que atiende Envigado ya tiene asignados su nombre, celular, ciudad, mascotas y el plan que le interesa.
4. El asesor ve lo que la persona preguntó, en un resumen y en la conversación completa.
5. La persona no tuvo que repetir nada de lo que ya dijo.
6. Hay una tarea de seguimiento para el siguiente día hábil, y la cola de su ciudad recibe un aviso.
7. Si la persona no acepta el aviso, no se guarda nada y el agente le dice que puede seguir preguntando por precios.
8. Si la persona pide no recibir mensajes de promociones, se registra su decisión. Queda en la lista, marcada, y no se le escribe con fines promocionales.
9. Si la misma persona vuelve a escribir desde el mismo celular, se actualiza su registro y no se crea otro.
10. Si la persona no dice su ciudad, el agente se la pregunta antes de asignarla.

### Condiciones

- Canal: solo WhatsApp.
- La asignación depende de la ciudad.
- Hoy lo que preguntan queda en el chat del celular de turno, y si vuelven una semana después nadie sabe qué se les dijo.
- Quien pida no recibir más mensajes debe ser respetado (Ley 1581 de 2012).

### Supuestos

- **S-1:** los interesados de Cali y Bucaramanga llegan a una bandeja compartida entre los asesores. Confirma Edgar.
- **S-2:** si la persona no dice su ciudad, el agente se la pregunta. Confirma Juan Palma.
- **S-3:** quien pidió no recibir mensajes queda asignado igual: queda registrado, pero no se le escribe. Confirma Edgar.
- **S-4 (confirmado por Edgar Mora):** los datos (nombre, celular y ciudad) se piden cuando la persona muestra interés, con un aviso corto de tratamiento de datos que acepte en el chat antes de registrarla.
- **S-5:** quien no acepta el aviso no se registra. Confirma Edgar.
- **S-6:** el texto legal del aviso lo aprueba Huellitas. Confirma Edgar.

### Prototipo

Segundo tramo del mismo chat de WhatsApp de f1-s1: la persona dice que le interesa el plan Completo y que vive en Envigado, acepta la autorización de datos y recibe el aviso de que su asesor la contactará.
Hecho por: Tatiana Hernández Luna.
[Pantalla en Figma](https://www.figma.com/design/PcTqknolBVhIw2h0QnbFap/HUELLITAS-PANTALLAS?node-id=5-1385&t=5dzjctJDpeDd8SyV-1)

**Autor:** Juan Palma

---

## HU técnica

**ID:** f1-s2 · **Autor:** Juan Enrique Rozo con Juan Palma · **Responsable de construcción:** Juan Palma y Juan Enrique Rozo

### Alcance

- Entra: Aviso y aceptación (Ley 1581) antes de registrar · No entra: Convertir el `Lead` en `Account`, `Contact` u `Opportunity`
- Entra: `Lead` de tipo «Plan familiar» con sus campos · No entra: Crear `Mascota__c` para el interesado (los datos van en campos del `Lead`)
- Entra: Deduplicación por celular · No entra: Los interesados de empresa (f1-s3)
- Entra: Asignación por ciudad a una cola · No entra: El orden por prioridad de la lista (f1-extra)
- Entra: `Task` de seguimiento y aviso a la cola · No entra: Quien pide un asesor en el momento (f1-s4)


### Recorrido de la HU funcional a los componentes

- Paso funcional: 1 · Dice que le interesa Completo · Componente que lo atiende: Tema «Cotización de planes y captura de prospectos»
- Paso funcional: 2-3 · Aviso y aceptación · Componente que lo atiende: `Individual` y `ContactPointTypeConsent` (Data Protection and Privacy)
- Paso funcional: 4-5 · Datos y confirmación · Componente que lo atiende: Flow «Registrar interesado» → `Lead`
- Paso funcional: 6-8 · Camilo abre la lista · Componente que lo atiende: App `Huellitas Consola`, pestaña Interesados, vista de lista por cola, página del `Lead`
- Paso funcional: 8 · Tarea · Componente que lo atiende: `Task` en la cola del `Lead`


### Componentes

**Agente**

- El agente que defina el ADR de organización del agente. Reutiliza el tema de f1-s1. Antes de registrar datos presenta el aviso de tratamiento de datos y guarda la aceptación; después pide solo los datos que faltan.

**Objetos y campos**

- `Lead` estándar con tipo de registro «Plan familiar» (`Plan_Familiar`). Campos estándar: `FirstName`, `LastName`, `MobilePhone`, `City`, `Company` (valor técnico «Particular»), `LeadSource = WhatsApp`, `Status` y `Rating`.
- Campos de captura nuevos en `Lead`:

- Campo: `Plan_Interes__c` · Tipo: Lookup a `Product2`, filtrado por `Family = Plan` · Uso: Plan que le interesa
- Campo: `Numero_Mascotas__c` · Tipo: Número · Uso: Cantidad de mascotas
- Campo: `Detalle_Mascotas__c` · Tipo: Texto largo · Uso: Especie, nombre y edad informada
- Campo: `Consulta_Inicial__c` · Tipo: Texto largo · Uso: Resumen comercial de lo que preguntó
- Campo: `Ultimo_Mensaje__c` · Tipo: Fecha y hora · Uso: Para ordenar y recalcular
- Campo: `Conversaciones__c` · Tipo: Número · Uso: Veces que escribió
- Campo: `Pidio_Asesor__c` · Tipo: Casilla · Uso: La usa f1-s4; **se crea en el PR de esta HU**


- `City` guarda el nombre canónico de las 6 ciudades (Bogotá, Chía, Medellín, Envigado, Cali, Bucaramanga) o el texto que dijo la persona.
- Al convertir el `Lead` (HU futura), estos datos pasan a `Account`/`Contact` y se crean los `Mascota__c`.

**Subflow de normalización del teléfono (reutilizable)**

- Lleva `MessagingEndUser.MessagingPlatformKey` a `+57` y diez dígitos y lo guarda en `MobilePhone`. Sin celular no se crea el `Lead`.

**Flow autolanzado «Registrar interesado»**

- Recibe nombre, ciudad, teléfono de la sesión, Id de la `MessagingSession`, mascotas, plan de interés y resumen.
- Busca un `Lead` con `MobilePhone` igual al número normalizado, `IsConverted = false`, `Status` abierto y `RecordTypeId = Plan_Familiar`. Si lo encuentra, lo actualiza: suma 1 a `Conversaciones__c`, actualiza `Ultimo_Mensaje__c` y anexa el resumen a `Consulta_Inicial__c`. Si no, lo crea.
- Actualiza `MessagingSession.LeadId` y `MessagingEndUser.LeadId`.

**Asignación**

- El `Lead` queda en la cola de su ciudad. Colas: «Interesados – Bogotá/Chía» (Paola), «Interesados – Medellín/Envigado» (Camilo) e «Interesados – Cali/Bucaramanga» (compartida, S-1). La decisión ciudad → cola vive en el Flow. Si la ciudad no corresponde a ninguna cola, se pregunta antes de asignar. No se usa `Asignacion_Comercial__mdt`.

**Seguimiento y aviso**

- `Task` con `WhoId` = `Lead`, asunto «Contactar interesado de [ciudad]», `OwnerId` = la cola del `Lead` (la cola admite `Task`) y `ActivityDate` = siguiente día hábil. El cálculo usa el mecanismo que decida ADR-F1-08, con `BusinessHours` «Huellitas Lun–Sáb 7–19» (America/Bogota) y los `Holiday` de Colombia.
- La cola notifica a sus miembros («Send Email to Members»), o el Flow envía una notificación personalizada. El mecanismo se valida en la SDO.
- `MessagingSession` conserva la conversación completa y `MessagingSession.LeadId` la enlaza con el `Lead`. `Consulta_Inicial__c` es un resumen y no reemplaza el historial.

**Autorización (Ley 1581)**

- Con Data Protection and Privacy habilitado, al aceptar el aviso el Flow crea o reutiliza un `Individual`, llena `Lead.IndividualId` y crea un `ContactPointTypeConsent` con `PartyId` = el `Individual`, `DataUsePurposeId` = «Contacto comercial», `ContactPointType = Phone`, `PrivacyConsentStatus = OptIn`, `CaptureDate`, `CaptureContactPointType` y `CaptureSource = WhatsApp`.
- Si la persona pide no recibir mensajes: `Individual.HasOptedOutSolicit = true`, `MessagingEndUser.MessagingConsentStatus = OptedOut`, y el consentimiento queda en `OptOut`. El `Lead` se registra igual, pero no se le escribe con fines promocionales.
- Si no acepta el aviso: no se crea `Individual`, consentimiento ni `Lead`.

### Revisión de seguridad y páginas

**Conjuntos de permisos**

- Conjunto: `Huellitas_AsesorPlanes` · Persona: Camilo, Paola · `Lead`: Lectura y edición de los «Plan familiar» de sus colas. No ven «Convenio empresa» · `Task`: Crear, leer y editar · `Individual` y consentimiento: Solo lectura · `MessagingSession` / `MessagingEndUser`: Lectura
- Conjunto: `Huellitas_AsesorConvenios` · Persona: Andrés Felipe · `Lead`: No ve «Plan familiar» · `Task`: Solo las de sus Leads · `Individual` y consentimiento: Sin acceso · `MessagingSession` / `MessagingEndUser`: Sin acceso
- Conjunto: `Huellitas_Gerencia` · Persona: Luz Adriana · `Lead`: Solo lectura · `Task`: Solo lectura · `Individual` y consentimiento: Solo lectura · `MessagingSession` / `MessagingEndUser`: Solo lectura
- Conjunto: `Huellitas_Agente` · Persona: Usuario de ejecución del agente · `Lead`: Crear y editar; sin eliminar ni convertir · `Task`: Crear · `Individual` y consentimiento: Crear y leer `Individual`; crear `ContactPointTypeConsent` · `MessagingSession` / `MessagingEndUser`: Editar `LeadId` y `MessagingConsentStatus`


- **Compartición:** `Lead` es privado (OWD). Los asesores ven los de las colas a las que pertenecen; la dueña ve por la jerarquía de roles.
- **FLS:** `Consulta_Inicial__c`, `Conversaciones__c` y `Ultimo_Mensaje__c` son de solo lectura para los asesores. `Pidio_Asesor__c` es de edición solo para el agente. Los campos obligatorios no llevan entradas de FLS.
- **Tipos de registro:** `Plan_Familiar` se asigna a `Huellitas_AsesorPlanes` y a `Huellitas_Agente`. El acceso al `Lead` no da acceso a la sesión: se prueban los dos modelos de compartición.
- **Aplicación y pestañas:** `Huellitas Consola` (aplicación de consola, propuesta) y la pestaña Interesados, visibles para los asesores desde su conjunto.

**Páginas Lightning**

- Qué: Página de registro «Lead – Plan familiar» · Para: `Lead` con tipo `Plan_Familiar` · Contenido: Encabezado (nombre, ciudad, plan, número de mascotas, `Rating`, marca «Solicitó asesor»), Path de `Status`, detalles, lista relacionada de sesiones de mensajería (por `LeadId`) y actividades abiertas
- Qué: Vista de lista «Interesados – Medellín/Envigado» (y las otras dos) · Para: `Lead` · Contenido: Filtra por cola, tipo `Plan_Familiar` y `IsConverted = false`
- Qué: Aplicación `Huellitas Consola` · Para: Asesores · Contenido: Pestaña Interesados y utilidad de Omni-Channel


**Tipos Lightning del agente:** sin tipo personalizado; la acción usa los tipos de las variables del Flow. Por confirmar en la org.

### Configuración

- El administrador configura las tres colas comerciales (objetos admitidos: `Lead` y `Task`) y sus miembros.
- `BusinessHours` «Huellitas Lun–Sáb 7–19» y `Holiday` de Colombia, sin objeto personalizado de festivos.
- Habilitar Data Protection and Privacy y crear el `DataUsePurpose` «Contacto comercial» (datos por runbook).
- No se configura `Regla_Comercial__mdt` ni `Asignacion_Comercial__mdt`.

### Datos de prueba

La interesada es «Valeria Prueba», de Envigado, con dos gatos (Mía y Nube) y plan Completo.

- Caso: Acepta el aviso · Esperado: `Lead` en la cola «Interesados – Medellín/Envigado», `Individual` enlazado, `ContactPointTypeConsent` en `OptIn`, `MessagingSession.LeadId` lleno y `Task` en la misma cola
- Caso: Dos formatos del mismo celular (`3XX…` y `+57 3XX…`) · Esperado: Actualizan el mismo `Lead`: `Conversaciones__c` = 2, sin duplicado
- Caso: Mensaje del lunes 07/12/2026 a las 9:00 p. m. · Esperado: La `Task` vence el miércoles 09/12/2026 (el 08/12 es festivo)
- Caso: Cali · Esperado: El `Lead` queda en «Interesados – Cali/Bucaramanga»
- Caso: Pide no recibir mensajes · Esperado: `HasOptedOutSolicit = true`, `MessagingConsentStatus = OptedOut`, el `Lead` sigue visible y marcado
- Caso: No acepta el aviso · Esperado: No se crea ningún registro
- Caso: No dice la ciudad · Esperado: El agente la pregunta antes de asignar


- Evidencia: conversación, `Lead`, `Task`, consentimiento y una prueba entrando con el usuario de asesor.
- Testing Center: captura y llamada a la acción. La cola, la `Task` y la sesión se validan en la consola.

### Dependencias

- f1-s1 (tema compartido).
- Modelo v3: campos de `Lead`; `Lead` → `MessagingSession`/`MessagingEndUser`; `Individual` → `Lead`; `Task.OwnerId` con cola.
- ADR-F1-08 (días hábiles) y texto legal del aviso (Huellitas).
- ADR-F1-03 (consentimiento y opt-out del `Lead`) y ADR-F1-04 (vínculo sesión-`Lead`): los resuelve el modelo v3. ADR-F1-05 (`Task` con propietario cola): se resuelve si la prueba sale bien en la SDO.
- base-seg-01 (conjuntos de permisos, colas y aplicación).
- Punto de entrada del agente (ADR de organización del agente).

### Despliegue

- **Metadata por PR:** tipo de registro y campos de `Lead` (incluido `Pidio_Asesor__c`), Flows y subflows, colas, notificación, vistas de lista, página de registro y los permisos dentro de base-seg-01.
- **Runbook:** miembros de las colas, `BusinessHours`, `Holiday`, habilitación de Data Protection and Privacy y registro del `DataUsePurpose`.
- No desplegar `Asignacion_Comercial__mdt`, `Regla_Comercial__mdt` ni campos de consentimiento propios.
- Los Flows se despliegan inactivos y se activan con RB-base-flows.

### Insumos para el prototipo (UX)

*Se borran después de la aprobación de UX.*

1. **Estados exactos:** conversación: `capturando_datos`, `pendiente_de_autorizacion`, `registrado`, `actualizado_existente`, `pendiente_de_dato`, `opt_out`, `error`. El estado comercial del `Lead` usa los valores de la SDO; no inventar una lista distinta. Un `Lead` abierto del mismo tipo y mismo teléfono se actualiza. La autorización se registra antes de crear el `Lead`.
2. **Campos en pantalla:**
   - Lista «Interesados por atender»: nombre, celular enmascarado, ciudad, plan de interés, número de mascotas, último mensaje, estado, cola o propietario y resumen.
   - Detalle del `Lead`: nombre, teléfono, ciudad, plan, número y detalle de mascotas, consulta inicial, origen WhatsApp, número de conversaciones, lista de sesiones y marca «No contactar por promociones» cuando aplique.
   - Seguimiento: asunto, vencimiento, estado y cola.
   - No mostrar datos clínicos ni crear fichas de mascota.
3. **Qué hace cada rol:** la persona interesada conversa y no entra a Salesforce. El asesor de planes consulta los `Lead` de sus colas y actualiza el seguimiento. El de convenios no ve estos `Lead`. El administrador configura colas, calendario y permisos. No dibujar: creación manual de cuenta, `Contact` o `Mascota__c`, ni conversión del `Lead`.
4. **Datos con nombres:** Valeria Prueba, Envigado, Completo, Mía y Nube. Cola «Interesados – Medellín/Envigado» (confirmar el nombre técnico en la SDO). Camilo solo como referencia visual. Tarea «Contactar interesado de Envigado». Celular ficticio `+57 3XX XXX XXXX`.
5. **Reglas con números:** `+57` más diez dígitos; deduplicación por teléfono normalizado, `IsConverted = false`, `Status` abierto y mismo tipo de registro; seguimiento el siguiente día hábil (lunes a sábado, 7:00 a. m. a 7:00 p. m., America/Bogota) con `Holiday` de Colombia.
6. **Dependencias (no dibujar):** f1-s1, f1-s3 y f1-s4 (comparten el patrón de captura), modelo v3, ADR-F1-08 y texto legal.
7. **Botones y textos:** «¿En qué ciudad estás?»; el texto legal aprobado por Huellitas con «Acepto» y «No acepto» (no inventarlo); «Listo, registré tus datos y tu consulta. El equipo de [ciudad] podrá continuar contigo»; opt-out: «Entendido. Tendré en cuenta que no deseas recibir mensajes promocionales»; si ya existe: «Actualicé tu solicitud con la información nueva». No dibujar botón de convertir `Lead` ni de crear mascota.
8. **Estados por pantalla:** conversación cargando «Un momento, estoy guardando tu solicitud…», error «No pude registrar tu solicitud ahora. Inténtalo de nuevo en unos minutos». Lista vacía «No hay interesados pendientes para esta ciudad». Detalle: cargando con esqueleto; error «No pudimos cargar este interesado. Revisa tu conexión e inténtalo de nuevo» con «Reintentar». Seguimiento sin `Task`: «No hay una llamada pendiente registrada». Cola no configurada para la ciudad: error operativo para el asesor; no se asigna en silencio a otra ciudad.


---

# f1-s3 · Una empresa pide convenio

- Estado: Borrador · pantalla pendiente (S2)
- Esfuerzo: 3 / M
- Orden de ejecución: 17 de 17
- Prioridad: Importante: reutiliza lo de f1-s2 y no bloquea a otras
- Entra en: Semana 3
- Depende de: f1-s2 (normalización, días hábiles, consentimiento y campos comunes de `Lead`), base-seg-01, ADR-F1-08
- Nube posible: Sales Cloud · Digital Engagement · Agentforce


---

## HU funcional

**ID:** f1-s3

### Contexto

Huellitas tiene hoy tres empresas con convenio y 260 planes de convenio activos. En convenio, el plan tiene 20 % de descuento para el empleado, y ese descuento no se suma con ningún otro. Este año siete empresas preguntaron y solo se cerró una, porque la solicitud llegó al WhatsApp de una sede y nadie se la pasó a Andrés Felipe a tiempo. La meta de Luz Adriana es que toda empresa que pida convenio reciba la llamada de Andrés Felipe en máximo dos días hábiles.

Esta HU reutiliza el registro de f1-s2 (aviso de datos, `Lead`, tarea y cola), pero para empresas: otro tipo de `Lead`, otra cola y otro asesor. El agente no habla del 20 %: eso lo explica Andrés Felipe en la llamada.

### Situación

La jefa de talento humano de una empresa de 200 empleados en Medellín escribe que quiere dar el plan como beneficio a su gente.

### Persona

Andrés Felipe Salazar · Asesor comercial de convenios con empresas. La persona que escribe es la jefa de talento humano de la empresa.

### Historia

- **Como** asesor comercial de convenios
- **Quiero** recibir cada empresa interesada con sus datos y un pendiente de llamada
- **Para** llamarla en máximo dos días hábiles y no perder el convenio

### Secuencia de navegación

**Parte A · Lunes, 9:00 p. m., por WhatsApp**

- Paso 1 · Quién: Ximena (jefa de talento humano) · Dónde: WhatsApp · Qué hace o ve: Escribe: «Quiero dar el plan como beneficio a mi gente»
- Paso 2 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Pregunta: «¿Cómo se llama la empresa que desea ofrecer Huellitas como beneficio?»
- Paso 3 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Pregunta: «¿Cuántas personas trabajan en la empresa?»
- Paso 4 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Pide su nombre, cargo y celular, y muestra el aviso de datos (Ley 1581) con «Acepto» y «No acepto»
- Paso 5 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Confirma: «Gracias. Registré el interés de [empresa]. Andrés Felipe o alguien del equipo de convenios te contactará en máximo dos días hábiles»


**Parte B · Dentro de los dos días hábiles, en la consola**

- Paso 6 · Quién: Andrés Felipe · Dónde: `Huellitas Consola` · Qué hace o ve: Abre la pestaña Interesados y la lista «Convenios por llamar»
- Paso 7 · Quién: Andrés Felipe · Dónde: Lista · Qué hace o ve: Ve la empresa, el número de empleados, la persona de contacto con su cargo y el vencimiento de la llamada
- Paso 8 · Quién: Andrés Felipe · Dónde: Página del interesado · Qué hace o ve: Abre el detalle y la tarea «Llamar a [empresa] por convenio»
- Paso 9 · Quién: Andrés Felipe · Dónde: Teléfono · Qué hace o ve: Llama a la empresa. Es él quien explica el descuento


### Criterios de aceptación

Se cumple cuando:

1. Andrés Felipe tiene registrada la empresa con el número de empleados y los datos de quien escribió (nombre, cargo y celular).
2. Andrés Felipe tiene un pendiente para llamarla en máximo dos días hábiles contados desde el mensaje.
3. La empresa recibe la confirmación de que la van a llamar, sin que el agente mencione el porcentaje de descuento.
4. Si falta el número de empleados, el agente se lo pregunta antes de registrar. Debe ser un entero positivo.
5. Si la persona pregunta por el descuento, el agente le dice que un asesor se lo explica en la llamada.
6. Si la persona no acepta el aviso de datos, no se guarda nada.
7. Si ya existe un registro abierto de la misma empresa y del mismo celular, se actualiza y no se crea otro.
8. Los asesores de planes no ven las empresas, y Andrés Felipe no ve a los interesados de planes.

### Condiciones

- Canal: solo WhatsApp.
- El plan de convenio tiene 20 % de descuento para el empleado y no se suma con ningún otro.
- Este año siete empresas preguntaron y solo se cerró una, porque la solicitud llegó al WhatsApp de una sede y nadie se la pasó a tiempo.
- La formalización del convenio (conversión, contrato y registro del 20 %) no es de esta HU.

### Supuestos

- **S-1:** los dos días hábiles se cuentan desde el mensaje. Confirma Juan Palma.
- **S-2:** el agente le pide a la empresa el nombre de la empresa, el número de empleados, y el nombre, cargo y celular de quien escribe. Confirma Juan Palma.
- **S-3:** el agente no menciona el 20 %: lo da Andrés Felipe. Confirma Juan Palma.
- **S-4:** quien no acepta el aviso no se registra. Confirma Edgar.
- **S-5:** el número de empleados es un entero positivo. Confirma Juan Palma.

### Prototipo

Pantalla pendiente (S2).

**Autor:** Juan Palma

---

## HU técnica

**ID:** f1-s3 · **Autor:** Juan Enrique Rozo con Juan Palma · **Responsable de construcción:** Juan Palma y Juan Enrique Rozo

### Alcance

- Entra: Tema «Convenios empresariales» · No entra: Convertir el `Lead` en `Account` Empresa, `Contact` u `Opportunity`
- Entra: `Lead` de tipo «Convenio empresa» · No entra: `Contract`, `ContractContactRole` y el registro del 20 % y su no acumulación
- Entra: Cola «Convenios» y `Task` a 2 días hábiles · No entra: Crear los 200 empleados como `Contact` ni inferir beneficiarios
- Entra: Aviso de datos y consentimiento (patrón de f1-s2) · No entra: Quién paga el plan (ADR-F1-06; es una HU futura de formalización)


### Recorrido de la HU funcional a los componentes

- Paso funcional: 1-4 · Pregunta y datos · Componente que lo atiende: Tema «Convenios empresariales»
- Paso funcional: 4 · Aviso · Componente que lo atiende: `Individual` y `ContactPointTypeConsent` (patrón de f1-s2)
- Paso funcional: 5 · Confirmación · Componente que lo atiende: Flow «Registrar empresa interesada»
- Paso funcional: 6-8 · Andrés Felipe abre la lista · Componente que lo atiende: App `Huellitas Consola`, vista «Convenios por llamar», página «Lead – Convenio empresa»
- Paso funcional: 8 · Pendiente · Componente que lo atiende: `Task` en la cola «Convenios»


### Componentes

**Agente**

- El agente que defina el ADR de organización del agente. Tema «Convenios empresariales»: recoge nombre de la empresa, número de empleados, ciudad y datos de quien escribe. No calcula ni promete el descuento.

**Objetos y campos**

- `Lead` estándar con tipo de registro «Convenio empresa» (`Convenio_Empresa`). Campos: `Company`, `NumberOfEmployees`, `FirstName`, `LastName`, `Title`, `MobilePhone`, `City`, `LeadSource = WhatsApp`, `Status`, `Consulta_Inicial__c` y `Ultimo_Mensaje__c`.

**Flow autolanzado «Registrar empresa interesada»**

- Reutiliza el subflow de normalización de f1-s2.
- Busca un `Lead` con `MobilePhone` igual al número normalizado, `IsConverted = false`, `Status` abierto y `RecordTypeId = Convenio_Empresa`, y lo actualiza o lo crea.
- Actualiza `MessagingSession.LeadId` y `MessagingEndUser.LeadId`.
- Si falta el número de empleados (entero positivo), se pregunta antes de registrar.

**Asignación y seguimiento**

- El `Lead` queda en la cola «Convenios» (miembro: Andrés Felipe). No se usa `Asignacion_Comercial__mdt`.
- `Task` con `WhoId` = `Lead`, asunto «Llamar a [empresa] por convenio», `OwnerId` = cola «Convenios» y `ActivityDate` = 2 días hábiles después del mensaje (mecanismo ADR-F1-08, con el mismo `BusinessHours` y `Holiday` que f1-s2).
- Se notifica a la cola «Convenios» y se confirma a la persona que la contactarán en máximo dos días hábiles. La respuesta no menciona el porcentaje.
- Autorización: el mismo patrón de `Individual` y `ContactPointTypeConsent` de f1-s2.

### Revisión de seguridad y páginas

**Conjuntos de permisos**

- Conjunto: `Huellitas_AsesorConvenios` · Persona: Andrés Felipe · `Lead`: Lectura, edición y **conversión** de los «Convenio empresa» de la cola «Convenios». No ve «Plan familiar» · `Task`: Crear, leer y editar · Otros: Lectura de `MessagingSession`
- Conjunto: `Huellitas_AsesorPlanes` · Persona: Camilo, Paola · `Lead`: **No ve** «Convenio empresa» · `Task`: Solo las de sus `Lead` · Otros: Sin acceso a las sesiones de convenios
- Conjunto: `Huellitas_Gerencia` · Persona: Luz Adriana · `Lead`: Solo lectura · `Task`: Solo lectura · Otros: Solo lectura
- Conjunto: `Huellitas_Agente` · Persona: Usuario de ejecución del agente · `Lead`: Crear y editar; sin convertir ni eliminar · `Task`: Crear · Otros: `Individual` y consentimiento como en f1-s2


- **Compartición:** `Lead` es privado. Andrés Felipe ve lo que pertenece a la cola «Convenios». Un `Lead` abierto «Plan familiar» con el mismo celular no se toca: se crea uno de convenio aparte.
- **FLS:** `Title` y `NumberOfEmployees` son de edición para el agente y el asesor de convenios; el resto como en f1-s2.
- **Tipos de registro:** `Convenio_Empresa` se asigna a `Huellitas_AsesorConvenios` y `Huellitas_Agente`.

**Páginas Lightning**

- Qué: Página de registro «Lead – Convenio empresa» · Para: `Lead` con tipo `Convenio_Empresa` · Contenido: Encabezado (empresa, empleados, contacto, cargo), Path de `Status`, detalles, sesiones de mensajería y actividades abiertas
- Qué: Vista de lista «Convenios por llamar» · Para: `Lead` · Contenido: Filtra por cola «Convenios», tipo `Convenio_Empresa` y estado abierto; ordena por vencimiento de la `Task`
- Qué: Aplicación `Huellitas Consola` · Para: Andrés Felipe · Contenido: Pestaña Interesados


**Tipos Lightning del agente:** sin tipo personalizado; usa los tipos de las variables del Flow. Por confirmar en la org.

### Configuración

- Cola «Convenios» (objetos: `Lead` y `Task`) con Andrés Felipe como miembro.
- `BusinessHours` y `Holiday` compartidos con f1-s2.
- El porcentaje del convenio no se expone en la conversación automática.

### Datos de prueba

La interesada es «Ximena Prueba», jefa de talento humano (`Title`) de «QA-Textiles del Valle S.A.S.», con `NumberOfEmployees = 200`, en Medellín, con un celular ficticio.

- Caso: Mensaje del lunes 07/12/2026 a las 9:00 p. m. · Esperado: El `Lead` queda en «Convenios» y la `Task` vence el jueves 10/12/2026 (el 08/12 es festivo y no cuenta)
- Caso: Mismo celular con un `Lead` «Plan familiar» abierto · Esperado: Se crea un `Lead` de convenio aparte; el otro no se toca
- Caso: Pregunta por el descuento · Esperado: El agente remite al asesor
- Caso: Sin número de empleados · Esperado: El agente lo pregunta antes de registrar
- Caso: No acepta el aviso · Esperado: No se crea ningún registro


- Evidencia: conversación, `Lead` y `Task`.
- Testing Center: clasificación del tema y registro.
- A mano en el QA cruzado: la conversación real y la vista de Andrés Felipe, con su usuario de prueba y nunca con un administrador.

### Dependencias

- f1-s2: subflow de normalización, mecanismo de días hábiles, patrón de consentimiento y campos comunes de `Lead`.
- Modelo v3 (`Title`, `NumberOfEmployees`, tipo de registro, `Task.OwnerId` con cola).
- ADR-F1-05 (`Task` con propietario cola) y ADR-F1-08 (días hábiles).
- base-seg-01 (cola y conjuntos).
- Futura: HU de formalización del convenio y ADR-F1-06.

### Despliegue

- **Metadata por PR:** tipo de registro de `Lead`, Flow, tema y acción, cola, vista de lista, página de registro y permisos dentro de base-seg-01.
- **Runbook:** miembro de la cola, `BusinessHours` y `Holiday`.
- No desplegar `Asignacion_Comercial__mdt` ni `Regla_Comercial__mdt`.
- Flows inactivos; se activan con RB-base-flows.

### Insumos para el prototipo (UX)

*Se borran después de la aprobación de UX.*

1. **Estados exactos:** conversación: `capturando_empresa`, `capturando_contacto`, `registrado`, `actualizado_existente`, `pendiente_de_dato`, `error`. Tipo de `Lead`: «Convenio empresa». `Status` con los valores de la SDO. La empresa sigue siendo `Lead` mientras no avance. Un `Lead` abierto del mismo tipo y celular se actualiza.
2. **Campos en pantalla:** formulario conversacional con empresa, empleados, ciudad, nombre, cargo, celular y resumen. Vista «Convenios por llamar»: empresa, empleados, ciudad, contacto, cargo, celular enmascarado, fecha de ingreso, estado, tarea y vencimiento. Detalle: `Company`, `NumberOfEmployees`, nombre, `Title`, `MobilePhone`, `LeadSource`, `City`, `Consulta_Inicial__c`. No mostrar el porcentaje en la conversación automática.
3. **Qué hace cada rol:** la persona de la empresa conversa. Andrés Felipe ve y gestiona los `Lead` y `Task` de «Convenios», llama y puede convertir. Los asesores de planes no ven convenios. El agente crea y actualiza, sin convertir. No dibujar: empleados individuales, mascotas, oportunidad ni contrato.
4. **Datos con nombres:** Ximena Prueba, QA-Textiles del Valle S.A.S., jefa de talento humano, 200 empleados, Medellín, cola «Convenios», tarea «Llamar a QA-Textiles del Valle S.A.S. por convenio», vencimiento 10/12/2026.
5. **Reglas con números:** máximo dos días hábiles desde el mensaje; empleados entero positivo; celular `+57` más diez dígitos; el 20 % lo informa el asesor y su registro queda fuera de esta HU.
6. **Dependencias (no dibujar):** f1-s2, modelo v3, ADR-F1-05, ADR-F1-08, cola y permisos de Andrés Felipe, y la HU futura de formalización.
7. **Botones y textos:** «¿Cómo se llama la empresa que desea ofrecer Huellitas como beneficio?»; «¿Cuántas personas trabajan en la empresa?»; «¿Me compartes tu nombre, cargo y celular para que nuestro asesor pueda llamarte?»; confirmación como en la secuencia; faltan datos: «Para registrar la solicitud necesito el nombre de la empresa, el número de empleados y los datos de contacto»; descuento: «Un asesor te explicará el beneficio en la llamada». No dibujar «Aplicar descuento», «Crear convenio» ni «Registrar empleados».
8. **Estados por pantalla:** conversación cargando «Un momento, estoy registrando la solicitud de convenio…»; error «No pude registrar la solicitud ahora. Inténtalo de nuevo en unos minutos». Lista vacía «No hay empresas pendientes de llamada». Detalle con esqueleto; error «No pudimos cargar la solicitud de convenio» con «Reintentar». Tarea con error de plazo: «No se pudo calcular el plazo de dos días hábiles. Revisa el calendario laboral».


---

# f1-s4 · Querer hablar con una persona

- Estado: Borrador · pantalla pendiente (S2)
- Esfuerzo: 5 / L
- Orden de ejecución: 9 de 17
- Prioridad: Importante: depende de f1-s2; de ella depende f2-s5 (comparte el pase a una persona)
- Entra en: Semana 3
- Depende de: f1-s1 (tema y respuestas), f1-s2 (`Lead`, `Pidio_Asesor__c`, `Task`, días hábiles), Omni-Channel, base-seg-01
- Nube posible: Sales Cloud · Digital Engagement · Omni-Channel · Agentforce


---

## HU funcional

**ID:** f1-s4

### Contexto

Hay preguntas que el agente no debe contestar solo. El plan Completo da 20 % en cirugías, pero el expediente no dice si cubre una cirugía que el perro ya necesita, así que el agente no puede inventar una respuesta. En ese momento la persona necesita un asesor sin repetir la conversación.

Las sedes abren de lunes a sábado, de 7 de la mañana a 7 de la noche. Si no hay asesor disponible, la persona no puede quedar sin respuesta: tiene que saber cuándo la van a contactar, y el asesor tiene que encontrarla pendiente al llegar.

Pasar a una persona se intenta una sola vez por sesión. Por eso las urgencias (f2-s5) se reconocen antes de llegar aquí.

### Situación

Un interesado pregunta si el plan le cubre la cirugía de cadera que su perro ya necesita, y pide hablar con alguien.

### Persona

Persona interesada que aún no es cliente, con un perro.

### Historia

- **Como** persona interesada con una duda que el asistente no debe resolver
- **Quiero** hablar con una persona sin repetir la conversación
- **Para** recibir una respuesta confiable sobre la cirugía de mi perro

### Secuencia de navegación

**Rama 1 · Hay un asesor disponible**

- Paso 1 · Quién: Mauricio · Dónde: WhatsApp · Qué hace o ve: Pregunta: «¿El plan Completo cubre la cirugía de cadera que Rocco ya necesita?»
- Paso 2 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: No responde sí ni no: «No quiero darte información incorrecta sobre una cirugía que ya necesita Rocco. Un asesor revisará tu caso contigo»
- Paso 3 · Quién: Mauricio · Dónde: WhatsApp · Qué hace o ve: Escribe: «Quiero hablar con alguien»
- Paso 4 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: «Te comunico con un asesor para que pueda revisar tu caso» y «Estoy buscando a alguien del equipo. Un momento, por favor»
- Paso 5 · Quién: Asesor · Dónde: `Huellitas Consola`, utilidad de Omni-Channel · Qué hace o ve: Recibe la conversación entrante y pulsa «Aceptar»
- Paso 6 · Quién: Asesor · Dónde: Espacio de trabajo de la conversación · Qué hace o ve: Ve toda la conversación anterior y, a un lado, el interesado con sus datos


**Rama 2 · No hay asesor disponible** (por ejemplo, sábado 05/12/2026 a las 8:00 p. m.)

- Paso 1-3 · Quién: Mauricio y agente · Dónde: WhatsApp · Qué hace o ve: Igual que en la rama 1
- Paso 4 · Quién: Agente · Dónde: WhatsApp · Qué hace o ve: Si Mauricio no ha aceptado el aviso de datos, se lo muestra (como en f1-s2). Registra su solicitud y le responde: «En este momento no hay asesores disponibles. Te contactaremos el lunes 07/12/2026 a primera hora»
- Paso 5 · Quién: Asesor · Dónde: `Huellitas Consola` → Interesados · Qué hace o ve: Abre la lista «Interesados – [su ciudad]». Mauricio aparece arriba, con la marca «Solicitó asesor»
- Paso 6 · Quién: Asesor · Dónde: Página del interesado · Qué hace o ve: Abre el `Lead`, ve la pregunta sobre la cirugía en el resumen y la conversación completa, y la tarea «Retomar conversación» con vencimiento ese día


### Criterios de aceptación

Se cumple cuando:

1. Cuando la persona pide hablar con alguien, o hace una pregunta que el agente no debe resolver (como la cobertura de una enfermedad que la mascota ya tiene), el agente no inventa la respuesta y le ofrece un asesor.
2. Si hay un asesor disponible, un asesor toma la conversación y ve todo lo que se habló antes.
3. Si no hay un asesor disponible, la persona sabe cuándo la van a contactar y el asesor la encuentra pendiente al llegar.
4. Fuera del horario de atención, el agente le dice que la contactarán el siguiente día hábil a primera hora.
5. La persona no tiene que repetir lo que ya dijo.
6. El agente nunca responde si la cobertura de una condición que la mascota ya tiene está incluida o excluida.
7. Una pregunta de precio que el agente sí puede resolver no se envía a un asesor.
8. Si la persona no acepta el aviso de datos, no se registra su solicitud y el agente le da el horario de atención.

### Condiciones

- Canal: solo WhatsApp.
- El plan Completo da 20 % en cirugías, pero el expediente no dice si cubre una cirugía que el perro ya necesita.
- Las sedes abren de lunes a sábado, de 7 de la mañana a 7 de la noche.
- Pasar a una persona se intenta una sola vez por sesión.

### Supuestos

- **S-1:** el horario de los asesores es el de las sedes. Confirma Edgar.
- **S-2:** a quien escribe fuera del horario se le contacta el siguiente día hábil, a primera hora. Confirma Edgar.
- **S-3:** si el agente no tiene respuesta sobre la cobertura de una enfermedad que la mascota ya tiene, no responde y pasa a un asesor. Pregunta para Edgar: ¿un plan cubre enfermedades que la mascota ya tiene?
- **S-4:** quien no acepta el aviso de datos no se registra y recibe el horario de atención. Confirma Edgar.
- **S-5:** una urgencia no entra por esta HU: se reconoce antes (f2-s5). Confirma Edgar.

### Prototipo

Pantalla pendiente (S2).

**Autor:** Juan Palma

---

## HU técnica

**ID:** f1-s4 · **Autor:** Juan Enrique Rozo con Juan Palma · **Responsable de construcción:** Juan Palma y Juan Enrique Rozo

### Alcance

- Entra: Tema «Escalamiento a asesor comercial» · No entra: Crear `Case` (es un escalamiento comercial, no un reclamo)
- Entra: Pase a persona con Omni-Channel · No entra: Atender urgencias (f2-s5)
- Entra: Rama sin asesor: `Lead`, `Pidio_Asesor__c`, `Task` · No entra: Responder la cobertura de condiciones que la mascota ya tiene
- Entra: Enlace sesión ↔ `Lead` · No entra: Crear un `Contact` o `Mascota__c` antes de tiempo


### Recorrido de la HU funcional a los componentes

- Paso funcional: Rama 1, paso 2 · No inventa · Componente que lo atiende: Tema «Escalamiento a asesor comercial»
- Paso funcional: Rama 1, paso 4 · Busca asesor · Componente que lo atiende: Omni-Channel Flow: «Check Availability for Routing»
- Paso funcional: Rama 1, pasos 5-6 · Asesor acepta · Componente que lo atiende: «Route Work» a la cola «Asesores comerciales»; utilidad Omni-Channel
- Paso funcional: Rama 2, paso 4 · Registra y avisa · Componente que lo atiende: Flow «Registrar interesado» (f1-s2), `Pidio_Asesor__c`, `Task`
- Paso funcional: Rama 2, pasos 5-6 · Lista y `Lead` · Componente que lo atiende: Lista «Interesados – [ciudad]» y página «Lead – Plan familiar»


### Componentes

**Agente**

- El agente que defina el ADR de organización del agente. Tema «Escalamiento a asesor comercial» (configuración de IA: fuera de esta revisión).
- Pasar a una persona se intenta una sola vez por sesión. Una duda de precio que el agente puede resolver no gasta ese intento.

**Sesión**

- `MessagingSession` conserva la conversación y `MessagingEndUser` representa el número de WhatsApp. No se crea un objeto personalizado de conversación.

**Omni-Channel Flow**

- La acción «Check Availability for Routing» comprueba si hay asesores disponibles en la cola «Asesores comerciales». Si los hay, «Route Work» enruta la `MessagingSession`. El asesor la acepta y ve el historial en la consola.

**Rama sin asesor disponible**

- Se invoca «Registrar interesado» (f1-s2) y se marca `Lead.Pidio_Asesor__c = true`. **El campo se crea en el PR de f1-s2**, no existe antes.
- Se crea una `Task` «Retomar conversación» en la cola del `Lead`, con vencimiento el siguiente día hábil a primera hora (ADR-F1-08), y se responde con esa fecha.
- Los datos del `Lead` son los de f1-s2; `Consulta_Inicial__c` guarda el resumen de la pregunta.
- Notificación: la misma que en f1-s2.
- El Flow llena `MessagingSession.LeadId` y `MessagingEndUser.LeadId`. No se crea un `Contact` antes de tiempo.

**Horario**

- Los días y las horas vienen de `BusinessHours` (lunes a sábado, 7:00 a. m. a 7:00 p. m.) y los festivos de `Holiday`. El texto de horario de una sede se arma con `Sede__c.Hora_Apertura__c` y `Hora_Cierre__c`.

### Revisión de seguridad y páginas

**Conjuntos de permisos**

- Conjunto: `Huellitas_AsesorPlanes` · Persona: Camilo, Paola · Qué recibe: Aceptar sesiones de la cola «Asesores comerciales», estados de presencia, lectura de `MessagingSession` (el acceso al `Lead` no da acceso a la sesión), `Lead` y `Task` de sus colas
- Conjunto: `Huellitas_AsesorConvenios` · Persona: Andrés Felipe · Qué recibe: **No recibe** estas conversaciones
- Conjunto: `Huellitas_Gerencia` · Persona: Luz Adriana · Qué recibe: Solo lectura
- Conjunto: `Huellitas_Agente` · Persona: Usuario de ejecución del agente · Qué recibe: Enrutar; crear y actualizar `Lead` y `Task`; actualizar `MessagingSession.LeadId`. No elimina


- **FLS:** `Pidio_Asesor__c` es de edición solo para el agente y de lectura para los asesores.
- **Compartición:** se prueban los dos modelos, el del `Lead` y el de la sesión.
- **Tipos de registro:** `Plan_Familiar` (el de f1-s2). No se usa `Case`.

**Páginas Lightning**

- Qué: Espacio de trabajo de la conversación (consola) · Contenido: Conversación completa, con un panel lateral del `Lead` que se abre por `LeadId` cuando el `Lead` existe
- Qué: Página «Lead – Plan familiar» (f1-s2) · Contenido: Se le agrega el indicador «Solicitó hablar con una persona» (`Pidio_Asesor__c`)
- Qué: Utilidad de Omni-Channel en `Huellitas Consola` · Contenido: Presencia y conversaciones entrantes


**Tipos Lightning del agente:** sin tipo personalizado. Por confirmar en la org.

### Configuración

- Omni-Channel, canal de mensajería, cola «Asesores comerciales», miembros, capacidad y estados de presencia.
- `BusinessHours` y `Holiday` compartidos.
- Mensaje para cuando no hay asesor disponible.
- No se crea `Case` ni un objeto de solicitudes de asesor.

### Datos de prueba

El interesado es «Mauricio Prueba», con el perro «Rocco» de 11 años. Pregunta por la cirugía de cadera y pide hablar con alguien. No se crea `Mascota__c`: el dato queda en `Detalle_Mascotas__c`.

- Caso: Hay un asesor disponible · Esperado: La sesión se enruta, el asesor la acepta y ve el historial
- Caso: Todos los asesores no disponibles, sábado 05/12/2026 a las 8:00 p. m. · Esperado: `Lead` con `Pidio_Asesor__c = true`, `MessagingSession.LeadId` lleno y `Task` para el lunes 07/12/2026 a primera hora
- Caso: Pregunta de precio sin pedir persona · Esperado: No escala
- Caso: Urgencia (f2-s5) · Esperado: No pasa por este tema
- Caso: No acepta el aviso · Esperado: No se registra; recibe el horario


- Evidencia: video, consola, historial, `Lead` y `Task`.
- Testing Center: clasificación y respuesta. La transferencia se prueba a mano.

### Dependencias

- f1-s1 (tema y respuestas de cotización).
- f1-s2: `Lead`, campos (incluido `Pidio_Asesor__c`), `Task`, normalización y días hábiles (ADR-F1-08).
- Omni-Channel y WhatsApp activos; usuarios, colas, capacidad y presencia.
- f2-s5 (urgencias): comparte el mecanismo de pase a una persona. El ADR de organización del agente dice dónde se reconoce la urgencia.
- f1-extra lee `Pidio_Asesor__c` como prioridad absoluta.
- ADR-F1-04 (resuelto por `MessagingSession.LeadId`), ADR-F1-05 y ADR-F1-08.
- base-seg-01.

### Despliegue

- **Metadata por PR:** tema, acción, Omni-Channel Flow, cola, página y permisos. `Pidio_Asesor__c` ya viaja con el PR de campos de `Lead` de f1-s2.
- **Runbook:** Omni-Channel, canal, miembros, capacidad, presencia, `BusinessHours` y `Holiday`.
- Flows inactivos; se activan con RB-base-flows.

### Insumos para el prototipo (UX)

*Se borran después de la aprobación de UX.*

1. **Estados exactos:** conversación: `en_atencion_agente`, `solicitando_transferencia`, `en_cola`, `atendida_por_asesor`, `pendiente_de_contacto`, `error`. Con disponibilidad: se enruta y el asesor continúa en el mismo historial. Sin disponibilidad: `Lead`, `Pidio_Asesor__c = true`, `Task` y la fecha de contacto. No crear `Case`. Si se detecta una urgencia, se abandona este flujo. La cobertura de una condición previa queda sin respuesta hasta que Edgar apruebe una regla.
2. **Campos en pantalla:** conversación del asesor (nombre o perfil, celular enmascarado, cola, estado de enrutamiento, hora de ingreso y transcripción completa), panel del `Lead` (nombre, teléfono, ciudad, plan, mascotas y resumen), seguimiento (tarea, vencimiento, estado y cola) e indicador «Solicitó hablar con una persona». No mostrar un `Case` ni una ficha clínica de Rocco.
3. **Qué hace cada rol:** el interesado pide una persona. El agente clasifica, responde solo con información aprobada y transfiere. El asesor de planes acepta la sesión y gestiona el `Lead` y la `Task`. El de convenios no recibe esta conversación. El administrador configura presencia, cola, capacidad y horario. No dibujar: creación de `Case`, urgencias dentro de este flujo, ni un formulario para volver a escribir los datos.
4. **Datos con nombres:** Mauricio Prueba, perro Rocco de 11 años, la pregunta «¿El plan Completo cubre la cirugía de cadera que Rocco ya necesita?», cola «Asesores comerciales» (confirmar el nombre técnico en la SDO), un asesor de prueba disponible y otro no disponible.
5. **Reglas con números:** horario lunes a sábado, 7:00 a. m. a 7:00 p. m.; horario de asesores igual al de sedes (pendiente); fuera de horario, el siguiente día hábil a primera hora; `Pidio_Asesor__c = true` va por encima de cualquier puntaje; capacidad de Omni-Channel no se fija en el prototipo.
6. **Dependencias (no dibujar):** f1-s1, f1-s2, f1-extra, f2-s5, ADR-F1-04, ADR-F1-05, ADR-F1-08 y la configuración de Omni-Channel.
7. **Botones y textos:** «Te comunico con un asesor para que pueda revisar tu caso»; «Estoy buscando a alguien del equipo. Un momento, por favor»; «En este momento no hay asesores disponibles. Te contactaremos el [día] a primera hora»; fuera de horario: «Nuestro equipo te contactará el siguiente día hábil a primera hora»; cobertura previa: «No quiero darte información incorrecta sobre una cirugía que ya necesita Rocco. Un asesor revisará tu caso contigo». No dibujar «Crear caso», «Comprar plan» ni «Hablar con urgencias». Aceptar la conversación es una acción del asesor en Omni-Channel, no un botón del interesado.
8. **Estados por pantalla:** conversación cargando «Estoy buscando a alguien del equipo…»; error «No pude comunicarte con un asesor en este momento. Dejé tu solicitud para que te contacten». Consola del asesor vacía «No tienes conversaciones pendientes en tu cola». Lista de pendientes vacía «No hay solicitudes pendientes de retomar». Historial cargando con esqueleto; error «No pudimos cargar el historial de esta conversación» con «Reintentar», sin mostrar una transcripción parcial como completa.


---

# f1-extra · Llamar primero a quien tiene más opción de cerrar

*Extra del frente 1: no cuenta para aprobar y no cambia f1-s1 a f1-s4.*

- Estado: Borrador · extra, sin pantalla
- Esfuerzo: 5 / L (propuesta: no está en la tabla del equipo)
- Orden de ejecución: Fuera de los 17. Se hace solo si f1-s1 a f1-s4 están hechas
- Prioridad: Importante · se aplaza
- Entra en: Semana 3 o después, si hay tiempo
- Depende de: f1-s1 a f1-s4, f1-s2 (`Lead`, consentimiento), f1-s4 (`Pidio_Asesor__c`), ADR-F1-07
- Nube posible: Sales Cloud


---

## HU funcional

**ID:** f1-extra

### Contexto

Cada mes escriben unas 300 personas que no son clientes y se cierran unas 25. La meta de Luz Adriana es llegar a 45 planes nuevos al mes. Al día siguiente de la noche en que escribieron, Camilo abre su lista y no tiene tiempo de llamar a todos a la vez: necesita saber a quién llamar primero.

El orden solo cambia a quién se llama primero. Nadie sale de la lista, y quien pidió hablar con una persona (f1-s4) va siempre arriba.

### Situación

Al día siguiente de la noche en que escribieron por WhatsApp, Camilo abre su lista de interesados de Medellín y Envigado. Una persona dijo que le interesa el plan Completo, que vive en Envigado y que tiene dos gatos. Otra solo preguntó cuánto cuesta un plan.

### Persona

Asesor comercial de su ciudad. Camilo atiende Medellín y Envigado, y Paola, Bogotá y Chía.

### Historia

- **Como** asesor comercial de mi ciudad
- **Quiero** ver primero a los interesados con más probabilidad de comprar
- **Para** llamar primero a quienes tienen más opción de cerrar y ayudar a pasar de 25 a 45 planes nuevos al mes

### Secuencia de navegación

- Paso 1 · Quién: Camilo · Dónde: `Huellitas Consola` → Interesados · Qué hace o ve: Abre la lista «Mis interesados», que ya trae el orden
- Paso 2 · Quién: Camilo · Dónde: Lista · Qué hace o ve: Ve primero a quien pidió un asesor (etiqueta «Solicitó asesor»), después a Valeria, con prioridad Alta y un motivo corto («Plan Completo · 2 mascotas · Ciudad informada · Volvió a escribir»), y al final a Sofía, que solo preguntó el precio
- Paso 3 · Quién: Camilo · Dónde: Lista · Qué hace o ve: Ve la marca «No contactar por promociones» en quien pidió no recibir mensajes
- Paso 4 · Quién: Camilo · Dónde: Fila del interesado · Qué hace o ve: Pulsa «Ver interesado» y abre la página del `Lead`
- Paso 5 · Quién: Luz Adriana · Dónde: `Huellitas Consola` → Informes · Qué hace o ve: Abre «Interesados por prioridad y ciudad»


### Criterios de aceptación

Se cumple cuando:

1. Camilo abre su lista y ve primero a quien pidió el plan Completo, vive en su ciudad y tiene dos mascotas.
2. Quien solo preguntó un precio aparece después, pero sigue en la lista.
3. Junto a cada interesado ve el motivo por el que está en ese lugar.
4. Quien pidió hablar con una persona (f1-s4) aparece siempre arriba, por encima de cualquier puntaje.
5. Quien pidió no recibir más mensajes aparece marcado y no se le contacta con promociones.
6. Cuando una persona escribe de nuevo o da un dato nuevo, su lugar en la lista se recalcula sin que nadie lo haga a mano.
7. Un interesado sin llamada sube en la lista con el tiempo, para que nadie se quede sin atender (el tiempo lo define Luz Adriana).

### Condiciones

- Canal: solo WhatsApp.
- Cada mes escriben unas 300 personas que no son clientes y se cierran unas 25. La meta es llegar a 45 planes nuevos al mes.
- El orden solo cambia a quién se llama primero. Nadie sale de la lista.
- La regla de prioridad debe poder cambiarla Natalia o Daniel, sin programador.
- Quien pida no recibir más mensajes se respeta (Ley 1581 de 2012).
- Solo se usan las licencias ya firmadas, y todo dato es ficticio.

### Supuestos

- **S-1:** las señales de ejemplo son: pidió un plan concreto, tiene más de una mascota, dio su ciudad o volvió a escribir. Las definen Luz Adriana, Paola y Camilo. Confirma Edgar.
- **S-2:** todo interesado sin llamada sube en la lista después de un tiempo que define Luz Adriana. Confirma Edgar.
- **S-3:** quien pidió hablar con una persona va siempre arriba. Confirma Juan Palma.
- **S-4:** pregunta abierta: ¿el extra también prioriza los `Lead` de convenio o solo los interesados de planes? Confirma Edgar.

### Prototipo

Pantalla pendiente (Tatiana, S2).

**Autor:** Juan Palma

---

## HU técnica

**ID:** f1-extra · **Autor:** Juan Enrique Rozo con Juan Palma · **Responsable de construcción:** Juan Palma y Juan Enrique Rozo

### Alcance

- Entra: Puntaje y categoría de prioridad en el `Lead` · No entra: Eliminar o esconder interesados de baja prioridad
- Entra: Motivo en una frase · No entra: Editar el puntaje a mano
- Entra: Orden de la lista con `Pidio_Asesor__c` primero · No entra: Enviar mensajes o campañas automáticas
- Entra: Informe para la dueña · No entra: La pantalla de pesos editables (queda bloqueada hasta ADR-F1-07)


### Recorrido de la HU funcional a los componentes

- Paso funcional: 1-2 · Lista ordenada · Componente que lo atiende: Vista de lista «Mis interesados» (orden de varias columnas)
- Paso funcional: 2 · Motivo · Componente que lo atiende: `Motivo_Puntaje__c`
- Paso funcional: 3 · Marca de opt-out · Componente que lo atiende: Campo fórmula `No_Contactar__c`
- Paso funcional: 6 · Recalcular · Componente que lo atiende: Flow before-save sobre `Lead` y Flow programado diario
- Paso funcional: 5 · Informe · Componente que lo atiende: Informe «Interesados por prioridad y ciudad»


### Componentes

**Campos de `Lead`**

- Campo: `Puntaje_Interes__c` · Tipo: Número (3,0), rango 0 a 100 · Uso: Puntaje
- Campo: `Motivo_Puntaje__c` · Tipo: Texto (255) · Uso: Frase corta para la lista
- Campo: `Rating` (estándar) · Tipo: Valores Alta, Media, Baja · Uso: Categoría
- Campo: `No_Contactar__c` · Tipo: Fórmula (casilla) = `Individual.HasOptedOutSolicit` · Uso: Marca de opt-out


**Señales (de f1-s1 y f1-s2)**

- Señal: Pidió un plan concreto · Campo: `Plan_Interes__c`
- Señal: Tiene más de una mascota · Campo: `Numero_Mascotas__c`
- Señal: Dio su ciudad · Campo: `City`
- Señal: Volvió a escribir · Campo: `Conversaciones__c` mayor que 1
- Señal: Tiempo sin llamada · Campo: `Ultimo_Mensaje__c` y `Task` abierta
- Señal: Prioridad absoluta · Campo: `Pidio_Asesor__c`


- No se crean objetos por señal. `NumberOfEmployees` solo aplica si se aprueba una fórmula aparte para convenios.

**Cálculo y orden**

- Flow before-save sobre `Lead` (tipo «Plan familiar»): calcula el puntaje al crear y al editar y actualiza `Puntaje_Interes__c`, `Rating` y `Motivo_Puntaje__c`, con un tope de 100 y sin contar dos veces la misma señal. Un Flow programado diario recalcula los `Lead` abiertos por antigüedad.
- `Pidio_Asesor__c = true` va siempre primero, sin importar el puntaje.
- **Pesos:** los cambian Natalia y Daniel sin programador. Un custom metadata type no sirve, porque requiere «Customize Application». Pendiente de ADR-F1-07: objeto `Factor_Prioridad__c`. Hasta aprobarlo, los pesos de la demo van fijos en el Flow y la pantalla de configuración queda bloqueada.

**Listas e informe**

- Vistas «Mis interesados» y «Convenios por llamar», filtradas por estado abierto y cola, con orden de varias columnas: `Pidio_Asesor__c` descendente y luego `Puntaje_Interes__c` descendente.
- Informe «Interesados por prioridad y ciudad» para la dueña.

### Revisión de seguridad y páginas

**Conjuntos de permisos**

- Conjunto: `Huellitas_AsesorPlanes` · Persona: Camilo, Paola · Puntaje, `Rating` y motivo: Solo lectura · `Factor_Prioridad__c` (cuando se apruebe): Sin acceso
- Conjunto: `Huellitas_AsesorConvenios` · Persona: Andrés Felipe · Puntaje, `Rating` y motivo: Solo lectura, solo si el extra prioriza convenios (S-4) · `Factor_Prioridad__c` (cuando se apruebe): Sin acceso
- Conjunto: `Huellitas_Gerencia` · Persona: Luz Adriana · Puntaje, `Rating` y motivo: Solo lectura e informe · `Factor_Prioridad__c` (cuando se apruebe): Solo lectura
- Conjunto: `Huellitas_Administradora`, `Huellitas_EncargadoTienda` · Persona: Natalia, Daniel · Puntaje, `Rating` y motivo: Solo lectura · `Factor_Prioridad__c` (cuando se apruebe): Crear, leer, editar y eliminar
- Conjunto: Flows (ejecución del sistema) · Persona: — · Puntaje, `Rating` y motivo: Son los únicos que escriben el puntaje, el motivo y `Rating` · `Factor_Prioridad__c` (cuando se apruebe): —


- **FLS:** `Puntaje_Interes__c`, `Motivo_Puntaje__c` y `Rating` son de solo lectura para todos los conjuntos; nadie los edita a mano.
- **Tipos de registro:** se usa `Plan_Familiar` (y `Convenio_Empresa` solo si S-4 lo aprueba).
- `Umbral_Nivel__c` queda reservado a Data 360 y no se reutiliza.

**Páginas Lightning**

- Qué: Vista de lista «Mis interesados» · Contenido: Nombre, ciudad, plan, mascotas, `Rating`, puntaje, motivo, último mensaje, solicitud de asesor y marca de opt-out
- Qué: Página «Lead – Plan familiar» (f1-s2) · Contenido: Se agregan puntaje, motivo y `No_Contactar__c` al encabezado y a los detalles
- Qué: Informe «Interesados por prioridad y ciudad» · Contenido: Para Luz Adriana, dentro de `Huellitas Consola`


**Tipos Lightning del agente:** no aplica; esta HU no usa el agente.

### Configuración

- Umbrales de `Rating` y pesos iniciales definidos con negocio.
- Aprobar ADR-F1-07 antes de construir la administración de pesos.
- Vistas de lista con orden de varias columnas e informe.

### Datos de prueba

- Caso: Valeria (Completo, 2 mascotas, ciudad, `Conversaciones__c` = 2) · Esperado: 70 (Alta), **provisional** hasta aprobar los pesos
- Caso: Mauricio (`Pidio_Asesor__c = true`) · Esperado: Siempre primero
- Caso: Sofía (Esencial, 1 mascota) · Esperado: Visible al final; si cambian sus señales, se recalcula
- Caso: `Lead` con opt-out · Esperado: Visible, marcado y sin contacto promocional


- Evidencia: capturas de la lista ordenada antes y después.
- Validar en la SDO si el orden de varias columnas queda guardado por usuario o como predeterminado de la vista.

### Dependencias

- f1-s1 a f1-s4, modelo v3 (campos de `Lead`, `Individual` → `Lead`).
- f1-s4: `Pidio_Asesor__c`.
- ADR-F1-03 (resuelto por el modelo v3) y ADR-F1-07 (pesos editables).
- base-seg-01.

### Despliegue

- **Metadata por PR:** campos (incluida la fórmula `No_Contactar__c`), Flows, valores de `Rating`, vistas, informe y permisos.
- `Factor_Prioridad__c`: solo después del ADR.
- Flows inactivos; se activan con RB-base-flows.

### Insumos para el prototipo (UX)

*Se borran después de la aprobación de UX.*

1. **Estados exactos:** categoría Alta, Media o Baja (`Rating`); puntaje 0 a 100; motivo corto; orden: `Pidio_Asesor__c` primero y luego puntaje descendente. Los `Lead` con opt-out siguen visibles y marcados. Sin cálculo: «Pendiente de cálculo» (no mostrar cero en silencio). No mostrar pesos editables hasta aprobar ADR-F1-07.
2. **Campos en pantalla:** lista «Mis interesados» como en la sección de páginas; filtros «Todas las ciudades», «Mi ciudad», «Todos los planes», «Todas las prioridades» y «Solicitó asesor»; informe con ciudad, cantidad de `Lead` por prioridad y detalle de motivos. No mostrar controles para editar puntaje, `Rating` ni motivo.
3. **Qué hace cada rol:** Camilo y Paola priorizan sus llamadas. Natalia y Daniel administrarán los pesos cuando se resuelva ADR-F1-07 (pantalla bloqueada). Luz Adriana consulta el informe. El Flow calcula. No dibujar: eliminar `Lead`, descartar baja prioridad, editar puntajes ni enviar mensajes.
4. **Datos con nombres:** Valeria Prueba (70, Alta, provisional), Mauricio Prueba (siempre primero), Sofía Prueba (Esencial, una mascota). Vista de Camilo: Medellín y Envigado; vista de Paola: Bogotá y Chía.
5. **Reglas con números:** rango 0 a 100; la solicitud de asesor va por encima del puntaje; los porcentajes por señal, los umbrales Alta, Media y Baja y el tiempo de espera **no están definidos**: no inventarlos. Referencia de contexto: unas 300 personas al mes, 25 cierres y la meta de 45.
6. **Dependencias (no dibujar):** f1-s1 a f1-s4, ADR-F1-03, ADR-F1-07.
7. **Acciones y textos:** acción principal «Ver interesado»; indicadores «Solicitó hablar con un asesor» y «No contactar por promociones»; «Pendiente de cálculo»; motivo legible, como «Plan Completo · 2 mascotas · Ciudad informada · Volvió a escribir». «Registrar llamada» solo si existe una acción de seguimiento aprobada.
8. **Estados por pantalla:** lista vacía «No hay interesados para los filtros seleccionados»; cargando con esqueleto de filas y filtros visibles; error «No pudimos cargar los interesados. Revisa tu conexión e inténtalo de nuevo» con «Reintentar». Detalle sin motivo: «Aún no hay explicación del puntaje». Informe vacío «No hay datos para el periodo seleccionado». Error de cálculo: «No se pudo actualizar la prioridad. Se conserva el último resultado disponible», con la fecha y hora del último cálculo. Configuración de factores bloqueada: «Pendiente de aprobación de reglas de prioridad».

---

## Preguntas abiertas del extra

- Id: F1-EX-P01 · Pregunta: El extra pide ver primero a los interesados «con más probabilidad de comprar», pero el expediente no dice qué significa eso. ¿Quién la define y con qué señales? · Respuesta: La definen Luz Adriana, Paola y Camilo, que conocen a quienes cierran. Para la demo bastan reglas simples sobre datos que ya recogen f1-s1 y f1-s2: pidió un plan concreto, tiene más de una mascota, dio su ciudad o volvió a escribir. Son señales de ejemplo; lo importante es que se puedan cambiar sin programador. Una señal que no salga de f1-s1 o f1-s2 obligaría a pedir más datos y alargaría la conversación
- Id: F1-EX-P02 · Pregunta: Si el asesor llama primero a los de arriba, ¿cómo evitamos que los de abajo se queden sin atender? · Respuesta: El orden solo cambia a quién se llama primero. Todo interesado sin llamada sube en la lista después de cierto tiempo, y Luz Adriana define cuánto. Si los de abajo nunca se llaman, el extra agrava el problema que hoy tiene Huellitas
- Id: F1-EX-P03 · Pregunta: En f1-s4, quien pide hablar con una persona debe ser atendido. En la lista priorizada, ¿esa persona va antes que el interesado con mayor probabilidad de comprar? · Respuesta: Sí. Va siempre arriba, por encima de cualquier puntaje. Así el extra no contradice lo que ya piden las situaciones obligatorias


