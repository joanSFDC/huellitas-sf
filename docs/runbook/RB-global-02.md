# Paso manual RB-global-02: conectar el orquestador al canal de WhatsApp (paquete BYOC)

## Id

RB-global-02

## HU

Propuesta de orquestación multiagente v3 y ADR-025: el orquestador atiende WhatsApp y chat web. ADR-027: nadie conversa en vivo; el enrutamiento solo lleva el mensaje al agente.

## ¿Por qué no viaja por metadata?

El canal de WhatsApp lo crea el paquete «WhatsApp BYOC Demo (Meta)» al configurarse en cada org, con su propio nombre y su definición `SEs_WhatsAppBYOC`. La asociación del número con la org (QR y mensaje de prueba) la guarda el intermediario del paquete, no la org. Por eso el canal y su conexión no se versionan: solo viajan los cambios de los agentes.

## Prerrequisitos

- RB-global-01 ejecutado: `Agente_Global_Huellitas` publicado y activo en la Core, con F1, F2, F3 y F4.
- RB-f1-05 ejecutado (F1 con convenios).
- Paquete «WhatsApp BYOC Demo (Meta)» instalado en la Core y su External Client App autorizada para el perfil System Administrator.
- Este PR desplegado. Los dos agentes (F1 y orquestador) se publican y activan de nuevo en el paso 1.

## Org destino

Org Core (la base).

## Quién lo ejecuta

Edgar, con Joan o Duván registrando el paso. El paso 4 necesita el teléfono con el número de WhatsApp que se va a conectar.

## Qué cambia en los agentes

- Con el canal BYOC, `MessagingEndUser.MessageType` llega como `Custom`, no como `WhatsApp`. El orquestador calcula `es_whatsapp` con los dos valores y deja de pedir verificación por correo en ese canal.
- El número sale de `MessagingEndUser.MessagingPlatformKey` (variable enlazada `TelefonoCanal`) y llena `telefono_whatsapp`. Se lo pasa a F1 con `inputs` junto con `canal`, `messaging_session_id` y `messaging_end_user_id`. F1 ya no pide el celular.
- Con BYOC `MessagingEndUser.ContactId` llega vacío. Por eso, en WhatsApp y sin `contact_id`, el orquestador busca al cliente por el número del canal con `Contacto_BuscarPorCelular` (una vez por conversación). Si hay exactamente un `Contact`, fija `contact_id`, marca `verificado_cliente` y deja `telefono_whatsapp` en formato +57; F2, F3 y F4 lo reciben en sus `inputs`. Si no hay contacto o hay varios, sigue como persona no cliente y F1 la atiende. El número del propio WhatsApp se toma como identidad: no se pide código por correo.
- El agente del orquestador necesita ver los `Contact`: su usuario usa `Huellitas_Global_Agente` (acceso al flow `Contacto_BuscarPorCelular` y a `Contact.MobilePhone`/`OtherPhone`). Si la búsqueda siempre devuelve «no encontrado» o «problema técnico», revisar ese permission set y el acceso del usuario a los contactos.
- Detalle de F2 (fuera de este PR): marca `Canal = "WhatsApp"` solo si `EndUserMessageType == "WhatsApp"`; con BYOC llega `Custom`, así que sus casos quedan con canal chat web.
- Seguimiento 1 (PR aparte, frente F2): F2 debe marcar `Canal = "WhatsApp"` también cuando `EndUserMessageType == "Custom"`, o recibir `canal` del orquestador.
- Seguimiento 2: `Custom` cuenta como WhatsApp. Si se agrega otro canal `Custom`, se identificaría solo por número y saltaría la verificación por correo; habría que distinguirlo por el nombre del canal antes de identificar por número.
- `messaging_session_id` y `messaging_end_user_id` se llenan en el orquestador desde `@MessagingSession.Id` y `@MessagingSession.MessagingEndUserId`, y viajan a F1. Al probar en la Core, confirmar que llegan con valor.

## Pasos exactos

1. Desplegar el PR, y publicar y activar F1 y el orquestador (`--skip-retrieve`), en el orden de RB-global-01: desactivar el orquestador, publicar y activar F1, publicar y activar el orquestador.
2. Seguir el setup del componente del paquete, que crea el canal de Messaging de tipo BYOC. En Setup > Messaging Settings, confirmar que el canal está activo.
3. Editar el canal: Setup > Messaging Settings > canal de WhatsApp. En «Routing Type» elegir **Agentforce Service Agent**, seleccionar `Agente_Global_Huellitas` y dejar como cola de respaldo la cola `MessagingSession` o la de mensajería de la org. Guardar y activar el canal. (Por metadata equivale a `sessionHandlerType = AgentforceServiceAgent`, `sessionHandlerAsa = Agente_Global_Huellitas` y `sessionHandlerQueue`.)
4. En el componente del paquete, **Upsert Routing Configuration**: escanear el QR con el WhatsApp del negocio y enviar el mensaje ya escrito. Debe salir «New Configuration Saved».
5. Si la conversación se queda pegada en una sesión vieja que no llega al agente, escribir «stop» desde el WhatsApp para reiniciarla.
6. **Alternativa si el canal no acepta el agente directo o los mensajes no llegan:** crear un Omni-Channel Flow desde la plantilla `TEMPLATE - [WA Meta] Inbound Routing`. En el elemento Route to Agentforce elegir `Agente_Global_Huellitas`, el canal de servicio Messaging y la cola de respaldo. Activarlo y poner el canal en Routing Type Omni-Flow con ese flow. Este flow solo lleva el mensaje al agente; no habilita chat en vivo con personas (ADR-027).

## Resultado esperado y evidencia

Un mensaje enviado al número conectado recibe respuesta del orquestador. Captura de la configuración del canal y de la conversación en `docs/runbook/img/`.

## Cómo se verifica

- Escribir «¿Cuánto cuesta el plan para 2 gatos?»: cotiza sin pedir datos.
- Escribir «Quiero que un asesor me contacte, soy [nombre] de [ciudad]» y responder «Acepto»: no pide el celular, y queda un `Lead` con el número de WhatsApp en formato +57 y la `Task` en la cola.
- Un convenio completo hasta «Acepto»: queda el `Lead` `Convenio_Empresa` y su `Task`.
- Desde un número que sea el celular de un `Contact` de prueba: «Quiero agendar una cita» no pide verificación por correo y pasa a F2 con su `contact_id`.
- Desde un número que no es cliente: «Quiero agendar una cita» pasa a F2 sin `contact_id`.
- El chat web no cambia: `sf agent test run -n Agente_Global_Pruebas`.
- Borrar después los `Lead`, `Task` y el `Contact` de prueba.

## Cómo se deshace

Poner el canal de nuevo en el enrutamiento anterior (cola) y desactivar el flow de enrutamiento si se usó la alternativa. El Lead y la Task de prueba se borran a mano.

## Estado y fecha

- [ ] Pendiente
- [ ] Ejecutado: AAAA-MM-DD, [nombre]
- [ ] Verificado: AAAA-MM-DD, [nombre]
