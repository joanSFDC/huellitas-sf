# Instrucciones de inserción del Site y chat web de Huellitas (`s4-site`)

- **Entregable:** `s4-site` / `e-site` — Site con chat para la página de Huellitas
- **Frente / Responsables:** Frente 2 (Tatiana Hernández y John Alejandro Pastor)
- **Org verificada:** Org Base (Core) — `trailsignup-a9c03d8d4335ec`
- **Canal y deployment:** `Huellitas_Chat_Web` (Enhanced Web Chat, atendido por `Agente_Global_Huellitas` / **Asistente Huellitas**)
- **Fecha de verificación en Core:** 2026-12-17
- **Referencias:** `docs/manuales/ficha-de-marca-huellitas.md` y `docs/runbook/RB-f2-03.md`

---

## Opción 1 — Usar el Site público de Huellitas (ya publicado en Core)

El Site público con la identidad visual de Huellitas y el chat web integrado está activo y disponible sin inicio de sesión en:

- **URL pública:** `https://trailsignup-a9c03d8d4335ec.my.site.com/HuellitasClinicaVeterinaria/`

Desde esta página el cliente puede abrir el chat de dos formas:
1. Haciendo clic en el botón **«Pedir una cita»** (abre automáticamente el chat).
2. Haciendo clic en la burbuja flotante violeta (`#472EA6`) en la esquina inferior derecha.

Si Huellitas desea usar esta página como enlace directo desde sus redes sociales, menú principal o botón de citas, no requiere código adicional.

---

## Opción 2 — Insertar el chat en la página web externa de Huellitas

Si Huellitas desea incrustar el mismo chat (**Asistente Huellitas**) dentro de su propio sitio web corporativo:

### Paso 1. Copiar el código de inserción desde Salesforce (Org Base)
1. Entrar en Salesforce como administrador.
2. Ir a **Setup → Embedded Service Deployments → `Huellitas_Chat_Web`**.
3. Abrir la sección **Install Code Snippet** y copiar el bloque `<script>` completo que genera la org (ya incluye los endpoints propios de la Org Base).

### Paso 2. Pegar el fragmento en la página web de Huellitas
1. Pegar el bloque `<script>` justo antes de la etiqueta de cierre `</body>` en las páginas donde se quiera mostrar la burbuja del chat.
2. *(Opcional)* Si la web tiene un botón propio (por ejemplo, **«Pedir una cita»**) y se quiere que abra el chat al hacer clic, invocar:

```js
embeddedservice_bootstrap.utilAPI.launchChat();
```

> **Importante:** cargar el script una sola vez por página. Si se incluye dos veces, el widget falla al inicializarse.

### Paso 3. Autorizar el dominio externo en Salesforce
Antes de probar en la web externa, el administrador de Salesforce debe autorizar el dominio de Huellitas (por ejemplo `https://www.huellitas.com`):

1. **Setup → CORS → Allowed Origins List → New:** agregar `https://<dominio-web-huellitas>`.
2. **Setup → Sites → `ESW_Huellitas_Chat_1796836782695` → Trusted Domains for Inline Frames:** agregar el mismo dominio para permitir el iframe del chat.

### Paso 4. Verificación
1. Abrir la página web en una ventana de incógnito y recargar sin caché (`Cmd + Shift + R` / `Ctrl + Shift + R`).
2. Confirmar que aparece la burbuja flotante violeta (`#472EA6`) abajo a la derecha sin errores de CORS en la consola del navegador.
3. Abrir el chat y comprobar que **Asistente Huellitas** se une a la conversación y muestra su saludo inicial en español.

---

## Evidencia en la Org Base (Core)

### Site público con chat cerrado
![Site público de Huellitas en Core con chat cerrado](./evidencia/core-site-cerrado.png)

### Chat abierto tras hacer clic en «Pedir una cita»
![Site público de Huellitas en Core con chat abierto y saludo de Asistente Huellitas](./evidencia/core-site-abierto.png)
