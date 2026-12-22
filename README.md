# Auteco Valle – SUMOTO S.A.

Sitio web multipágina para los concesionarios Auteco de SUMOTO S.A. en el Valle del Cauca.
Stack: React 18 + Vite 5 + React Router 6. Fuentes Archivo e Inter auto-hospedadas con `@fontsource`, sin CDN.

## Arranque

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera /dist para publicar
npm run preview    # prueba local del build
```

El sitio usa rutas SPA. Ya vienen las reglas de reescritura para el hosting:

| Hosting | Archivo |
|---|---|
| Vercel | `vercel.json` |
| Netlify | `public/_redirects` |
| Apache / cPanel | `public/.htaccess` |

## Pestañas (una por ítem del menú)

| Ruta | Página |
|---|---|
| `/` | Inicio: carrusel de campañas, marcas, categorías, ofertas y destacadas |
| `/motos` y `/motos/:categoria` | Catálogo con filtros (marca, precio, solo con bono), búsqueda, orden y comparador |
| `/ofertas` | Modelos con bono o beneficio |
| `/marcas` y `/marcas/:marca` | TVS, Victory, Kymco, Ceronte, Zontes |
| `/moto/:slug` | Ficha: galería, versiones, precio con bono, ficha técnica, prueba de manejo |
| `/comparar` | Hasta 3 modelos lado a lado |
| `/financiacion` | Simulador de cuota inicial y solicitud de crédito |
| `/posventa` | Taller, repuestos y garantía |
| `/sedes` | Puntos de venta en el Valle |
| `/contacto` | Canales y formulario |
| `/actualizaciones` | Panel interno de precios y promociones (enlace discreto en el pie) |

Todos los formularios abren WhatsApp con el mensaje armado e incluyen la autorización de datos (Ley 1581 de 2012). No se guarda información en ningún servidor.

## Dónde editar

| Qué | Archivo |
|---|---|
| Modelos, versiones, precios, bonos, specs, colores | `src/data/catalogo.js` |
| WhatsApp, teléfono, correo, redes, sedes, vigencia de precios | `src/data/sitio.js` |
| Banners del Inicio (`BANNERS`) y "Las más buscadas" (`DESTACADAS`) | `src/utils/catalogo.js` |
| Colores, tipografía y estilos | `src/styles/global.css` (variables en `:root`) |
| Logo | `src/components/Logo.jsx`: pon el logo oficial en `public/brand/logo.svg` y cambia `USAR_LOGO_OFICIAL = true` |

Precios: `precio` es el valor de lista del modelo 2027, `bono` es el descuento en pesos y `descuento` un porcentaje adicional (0–100, opcional). El precio mostrado es `precio·(1 − descuento/100) − bono`. Si no hay bono, usa `bono: 0`. Para beneficios que no son dinero (p. ej. Zontes "SOAT + matrícula"), usa `promo: 'texto'`.

## Panel interno `/actualizaciones`

Permite editar nombre de modelo, precio, bono ($) y descuento (%) por versión sin recompilar. Los cambios se guardan en `data/motos.json` (overrides que el sitio fusiona sobre el catálogo base al cargar) y se ven al instante en tarjetas, fichas, comparador y simulador.

- **Backend:** `public/api/index.php` (PHP; se copia a `dist/` con el build). Acciones `session`, `login`, `logout`, `guardar` y `restablecer`. Requiere **PHP 7.3+** (compatible con versiones anteriores en la cookie de sesión). Sesión con cookie `HttpOnly` + `SameSite=Lax` (+ `Secure` en HTTPS), token CSRF en `X-CSRF-Token` y límite de 5 intentos / 15 min por IP.
- **Credenciales:** variable de entorno `ADMIN_USER` + `ADMIN_HASH` (recomendado) o `public/api/config.local.php` (en `.gitignore`). Genera el hash abriendo `/api/hash.php?clave=TU_CONTRASEÑA` en el servidor, pega la línea en `config.local.php` junto a `ADMIN_USER` y **borra `hash.php` después**.
- **Permisos:** Apache/PHP debe poder crear y escribir `data/` y `api/data/` dentro del sitio (755/644 habituales en cPanel).
- **Prueba local (requiere PHP instalado):** `npm run build && php -S localhost:8000 -t dist server.php` → http://localhost:8000 — `server.php` emula el rewrite del SPA y no se despliega.

### Desplegar sin perder los cambios del panel

Los overrides del panel (`data/motos.json`) **solo existen en el servidor**: el build no los incluye, así que subir `dist/` no los toca. Para que eso se mantenga:

1. Opcional pero recomendado — respaldo antes de subir:
   `npm run respaldo:precios -- https://tudominio.com` (guarda copia en `backups/`)
2. `npm run build`
3. Sube `dist/` por FTP en modo normal ("sobrescribir si es distinto"). **Nunca uses modo espejo/sincronizar con borrado**: ese modo eliminaría `data/` del servidor.
4. La carpeta `data/` del servidor es estado vivo — no la subas, no la borres, no la reemplaces. Si algún día se pierde, sube el último `backups/motos-*.json` como `data/motos.json`.

Nota: los overrides de versiones van por **índice** (0, 1, 2…). Si reordenas o eliminas versiones de un modelo en `src/data/catalogo.js`, revisa `data/motos.json` en el servidor.

## Cómo agregar las fotos que faltan

1. Cada modelo tiene su carpeta en `src/assets/motos/<slug>/`.
2. Copia las imágenes allí con nombres `01.webp`, `02.webp`, … (también sirven `.png` y `.jpg`). La `01` es la principal.
3. El sitio las detecta solo. Mientras la carpeta esté vacía se muestra el aviso "Foto próximamente".

Recomendado: fondo transparente, 1200 × 800 px, formato WebP.

**Modelos sin foto (carpetas vacías, con un `LEEME.txt`):**

- TVS: `tvs-sport-110-fi`, `tvs-ntorq-125`, `tvs-dazz-110`, `tvs-apache-200-carb-abs`, `tvs-apache-rtr-200-4v`
- Victory: `victory-mrx-125-s`, `victory-mrx-150`, `victory-mrx-200`, `victory-mrx-arizona`

**Carpeta `fotos-por-asignar/`.** Fotos del paquete que no se pudieron asignar con certeza. Muévelas a la carpeta correcta o descártalas:

| Foto | Situación |
|---|---|
| #54–56 | Son MRX 150, 200 o Arizona; falta identificarlas |
| #12 | Apache 160 FI Racing gris humo; validar si corresponde a la versión Racing Duo Tono |
| #11 | Apache 160 FI ABS Edición Especial; no está en la lista de precios |
| #17 y #18 | Apache RTR 310; no está en la lista de precios |

Esta carpeta no forma parte del build.

## Pendientes antes de publicar

- [ ] Datos reales de las sedes, WhatsApp, teléfonos, correo y redes. Todo lo marcado `POR CONFIRMAR` está en `src/data/sitio.js`.
- [ ] Logo oficial y colores exactos de marca. Los colores actuales son aproximados.
- [ ] Financiación:
  - Las entidades aliadas son marcadores.
  - La tasa está desactivada (`TASA_MENSUAL = null` en `src/pages/Financiacion.jsx`), así que el simulador solo calcula la cuota inicial y no muestra cuotas mensuales.
- [ ] Fichas técnicas:
  - Son de referencia pública (fuente indicada en cada ficha); validar con la ficha oficial Auteco.
  - Victory Bet ADV, TVS Sport 110 FI, Ntorq 125 y otros modelos aparecen sin ficha.
- [ ] Notas por confirmar, que se muestran en la ficha del modelo:
  - Apache RTR 160 4V Racing Duo Tono
  - King Deluxe Pasajero
  - Colores de la MRX 125
- [ ] Beneficios activos "SOAT + matrícula": Zontes 200 U1, X1 FI y Agility Fusion (ambas versiones). Confirmar condiciones comerciales.
- [ ] Vigencia de precios: octubre de 2026 (`vigenciaPrecios` en `sitio.js`). Actualizar cada mes.
- [ ] Texto de la política de tratamiento de datos: revisar con el área jurídica.

Fuente de precios: lista "PRECIOS OCTUBRE BAJAJ AUTECO", hoja AUTECO 2027 (64 referencias, 32 modelos).
