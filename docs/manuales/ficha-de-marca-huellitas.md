# Ficha de marca de Huellitas (f2-extra, F2-EX-P01)

- **Fecha:** 2026-12-11
- **Origen:** guía de marca de Huellitas, versión 1.0 (marca real, no ficticia)
- **Hecha por:** Tatiana Hernández (Frente 2)
- **Se aplica en:** el tema del Site (Experience Builder) y el Branding del chat `Huellitas_Chat_Web` (Setup → Embedded Service Deployments)
- **Pasos para aplicarla:** `docs/runbook/RB-f2-03.md`

Los colores y las fuentes son los que la guía de marca trae escritos en su tablero de paleta (`#472EA6`, `#D3E8B0`, `#AEC7FD`, `#F0E3D3`, Baloo 2 y Nunito). Se tomaron de la imagen del tablero. Si Edgar o Luz Adriana entregan el archivo original, solo hay que contrastarlos.

## 1. Valores de la marca

| Elemento | Valor | Uso |
|---|---|---|
| Violeta (principal) | `#472EA6` | Logo, botones, encabezados, botón y mensajes del chat |
| Verde claro | `#D3E8B0` | Detalles y resaltados |
| Azul claro | `#AEC7FD` | Detalles y fondos de apoyo |
| Crema | `#F0E3D3` | Color de apoyo de la paleta (ver diferencias, punto 2) |
| Fuente de títulos | Baloo 2 | Heading 1 y 2 del Site |
| Fuente de textos | Nunito | Textos del Site |
| Logo | «HUELLITAS · Clínica Veterinaria» con la huella | Encabezado del Site y logo del chat |
| Isotipo | La huella sola | Avatar del agente en el chat |

Legibilidad: el violeta sobre blanco da 9,5:1 y sobre crema 7,5:1. Los botones violeta llevan letra blanca. El verde y el azul son claros y solo van de fondo, con letra violeta oscuro.

## 2. Archivos

Están en el espacio de CMS «Huellitas».

| Archivo | Nombre en el CMS |
|---|---|
| Logo | Logo Huellitas |
| Isotipo | browser |
| Foto de las mascotas | Mascotas Huellitas |
| Fondo | fondo 2 |

## 3. Qué valor va en cada sitio

### Site (Experience Builder → tema y estilos)

| Dónde | Valor |
|---|---|
| Color de acento y botones | `#472EA6`, texto `#FFFFFF` |
| Fuente base | Nunito |
| Fuente de Heading 1 y 2 | Baloo 2 |
| Fondo de la página | `#FEF4E8` |
| Color del texto | `#1A1B1E` |
| Logo | Componente de imagen en el encabezado del Theme Layout |

### Chat (Branding de `Huellitas_Chat_Web`)

| Campo | Valor |
|---|---|
| Fuente | Trebuchet MS |
| Botón del chat | `#472EA6` |
| Texto del encabezado | `#472EA6`, sobre encabezado `#FFFFFF` |
| Mensajes del cliente | `#472EA6` |
| Logo | Logo Huellitas |
| Avatar del agente | Isotipo |
| Ícono del botón flotante | Sin imagen |
| Tamaño de la ventana | 320 × 480 px (el de fábrica) |

## 4. Diferencias con la guía

1. **Fuente del chat.** La lista del Branding no ofrece Nunito. Se usa Trebuchet MS, la más parecida entre las que acepta (ADR-029, supuesto S-2).
2. **Fondo de la página.** El tema usa `#FEF4E8`. El crema de la paleta es `#F0E3D3`, pero en la propia guía la maqueta de la página web tiene un fondo más claro, de unos `#FBF1E8` (medido en la imagen de la maqueta). Se dejó `#FEF4E8`, que está muy cerca de esa maqueta. Se cambia solo si Edgar o Luz Adriana piden el crema de la paleta.
3. **Color principal del chat.** Los campos `primaryColor` y `headerColor` del chat quedaron en el valor de fábrica (`#1A1B1E`). La marca se ve en el botón, el texto del encabezado y los mensajes del cliente.
4. **Ícono del botón flotante.** Sin imagen a propósito.
5. **Dirección de las imágenes del chat.** Apuntan a la ruta de `Huellitas Site 2` (`/HuellitasClinicaVeterinaria/`), el Site oficial desde el 2026-12-11. Si se cambia el Site oficial, hay que cambiarlas y volver a publicar el deployment.

## 5. Cómo cambiar la marca (sin código, en menos de 10 minutos)

Lo hace la persona que designe Edgar (F2-EX-P04).

**Logo o color en el Site:** Builder → estilos o imagen del encabezado → cambiar → Publish.

**Logo o color en el chat:** Setup → Embedded Service Deployments → `Huellitas_Chat_Web` → Branding → cambiar → Guardar → **Publish del deployment** (publicar solo el Site no basta).

Comprobar abriendo el Site en incógnito y recargando con `Cmd + Shift + R`.

## 6. Pendiente

- Contrastar los códigos con el archivo original de la guía, si lo entregan (Edgar o Luz Adriana).
- Definir quién cambia la marca en la base (F2-EX-P04, Edgar).
