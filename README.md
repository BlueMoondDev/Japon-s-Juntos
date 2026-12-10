# Japonés juntos (GitHub Pages)

Web estática, sin servidor. Cada página tiene su propio archivo.

## Estructura
- Páginas: `index.html` (entrada), `hoy.html`, `palabras.html`, `foro.html`, `perfil.html`, `ajustes.html`.
- `js/`: `store.js` (datos y usuarios), `ui.js` (tema, cabecera, tarjeta de palabra) y un archivo por página (`hoy.js`, `palabras.js`, `foro.js`, `perfil.js`, `ajustes.js`, `login.js`).
- `css/base.css` (estructura) y `css/temas.css` (paletas y decoración). Para crear una paleta nueva, copia un bloque de `temas.css` y añádela a `TEMAS` en `js/ui.js`.
- `data/`: `users.json` (los 2 usuarios), `words.json` (palabras publicadas), `users/<usuario>.json` (perfil y mensajes compartidos).

## Puesta en marcha
1. Crea un repositorio público, sube todo y activa Settings → Pages → Deploy from a branch → `main` / `(root)`.
2. Usuarios iniciales: `sensei` (añade la palabra del día, contraseña `cambia-esto-1`) y `alumno` (`cambia-esto-2`). **Cámbialos**: abre `crear-usuarios.html`, descarga `users.json` y sustitúyelo en `data/`.
3. Entrad desde `https://USUARIO.github.io/REPO/` (no abriendo el archivo con doble clic).

## Palabras: publicación automática (opcional, solo en el dispositivo de quien enseña)
En Ajustes aparece "Publicación automática". Se crea una vez un token de GitHub **solo para este repositorio** con permiso *Contents: Read and write*, se pega ahí y listo: cada palabra nueva se sube sola a `data/words.json`. El token se guarda en ese navegador, nunca en el repositorio, y la otra persona no necesita nada.
Sin activarla, la palabra se guarda en el navegador y se publica descargando `words.json` y subiéndolo a `data/`.

## Apariencia (Ajustes, por dispositivo)
Paletas (Índigo, Sakura, Matcha, Noche, Tinta de contraste alto), color de acento propio, tipo de letra, tamaño del texto, cuadrícula de escritura y modo sin animaciones.
Fondos: Olas, Shoji, Puntos, Bambú, Liso o **tu propia imagen** (se reduce y se guarda en el dispositivo), con control de intensidad. Para añadir un diseño nuevo, agrégalo en `css/temas.css` (variable `--p-nombre`) y en `FONDOS` de `js/ui.js`.
Al cambiar de página el contenido se desliza suavemente (se desactiva con "Sin animaciones" o si el sistema lo pide).

## Foro y perfil
Se guardan en cada navegador. Para compartirlos: Perfil → "Descargar mi archivo", súbelo a `data/users/` o pásaselo a tu pareja para que lo importe.
Cada uno puede **borrar sus propios mensajes** (botón Borrar). El borrado llega a la otra persona cuando se comparte el archivo actualizado; nadie puede borrar los mensajes del otro.

## Importante
Todo lo que hay en `data/` es público. El inicio de sesión es una puerta de cortesía, no seguridad real. Usad contraseñas largas y no pongáis datos personales.

## Sincronización automática de perfiles (Cloudflare Worker + JSON en GitHub)
Los perfiles se siguen guardando exclusivamente como archivos JSON en `data/users/<usuario>.json`. Cloudflare Worker no almacena perfiles ni usa una base de datos: valida el inicio de sesión y hace de intermediario seguro para crear el commit en GitHub. El token de GitHub permanece como secreto del Worker.

### Configuración (una sola vez)
1. En Cloudflare, crea un **Worker** nuevo y publica el contenido de `worker.js` (o despliega este proyecto con Wrangler).
2. En `wrangler.toml`, sustituye `TU_USUARIO_GITHUB`, `TU_REPOSITORIO` y `TU_USUARIO_GITHUB.github.io`. `ALLOWED_ORIGIN` debe ser solo el origen, por ejemplo `https://miusuario.github.io` (sin la ruta del repositorio ni `/` final). Comprueba también que `GITHUB_BRANCH` coincide con la rama que publica Pages.
3. Crea un Fine-grained Personal Access Token de GitHub limitado a este repositorio, con **Contents: Read and write**. Guárdalo como secreto del Worker, nunca en el repositorio:
   - `GITHUB_TOKEN`
   - `SESSION_SECRET` (genera uno aleatorio largo, por ejemplo con `openssl rand -hex 32`).
4. Configura las variables `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH` y `ALLOWED_ORIGIN` en el Worker. Con Wrangler puedes guardar los secretos con `npx wrangler secret put GITHUB_TOKEN` y `npx wrangler secret put SESSION_SECRET`, y publicar con `npx wrangler deploy`.
5. Copia la URL pública del Worker (por ejemplo `https://japones-juntos-profile-writer.TU_SUBDOMINIO.workers.dev`) y reemplaza en `js/store.js` el valor de `PROFILE_API` por esa URL.
6. Sube los cambios de la web a GitHub Pages. A partir de entonces, cada inicio de sesión obtiene una sesión firmada y cada guardado de perfil actualiza automáticamente el JSON del usuario.

**Importante:** cada persona debe iniciar sesión en cada dispositivo. El perfil se sincroniza entre dispositivos; los ajustes visuales y otros datos que todavía usan `localStorage` siguen siendo locales. Los archivos de `data/` son públicos porque el repositorio de GitHub Pages es público. No guardes información sensible. El tamaño combinado de avatar y banner está limitado para respetar el límite de escritura de GitHub.
