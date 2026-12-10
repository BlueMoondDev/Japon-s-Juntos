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
