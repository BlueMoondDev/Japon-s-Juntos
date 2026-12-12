# Japonés Juntos — versión Supabase

Esta versión sustituye el guardado de perfiles con Cloudflare Worker/GitHub por Supabase Auth + tabla `profiles`. El diseño y las páginas de la web se mantienen.

## Antes de publicar

1. Crea un proyecto en https://supabase.com/.
2. En **SQL Editor**, crea una consulta nueva, pega el contenido de `supabase_setup.sql` y ejecútala.
3. En **Authentication → Providers → Email**, desactiva **Confirm email**. Esta aplicación usa un correo interno generado a partir del nombre de usuario (`nombre@japones-juntos.app`); no envía correos reales.
4. En **Project Settings → API** copia la **Project URL** y la clave **Publishable key**. Nunca uses `service_role` en la web.
5. La URL y la Publishable key de tu proyecto ya están configuradas en `js/store.js`.
6. Sube el contenido de esta carpeta a GitHub Pages.

## Crear las cuentas iniciales

La primera vez, abre la web, escribe el nombre de usuario y contraseña y pulsa **Crear cuenta por primera vez**. Hazlo para cada usuario autorizado que figure en `data/users.json`. Contraseña mínima: 8 caracteres. Después se usa **Entrar** normalmente.

El SQL autoriza las dos cuentas actuales (`arrow8b` e `iris_luna`) y asigna `teacher` a `arrow8b` y `student` a `iris_luna`. Si cambias los nombres, actualiza la lista del trigger y la asignación de rol en `supabase_setup.sql` antes de ejecutarlo.

**Importante sobre las contraseñas:** las contraseñas antiguas de `data/users.json` no se pueden migrar automáticamente a Supabase Auth. Cada persona debe crear su cuenta una vez con la contraseña que quiera usar. El fichero `data/users.json` se conserva solo para identificar los usuarios autorizados y sus roles; he eliminado de él los hashes y sales de las contraseñas antiguas.

## Qué se sincroniza

- Nombre visible, descripción, avatar, banner, paleta, color de acento, tipografía, tamaño de texto, fondo elegido, intensidad, animaciones y fondo personalizado: Supabase, por cuenta y entre dispositivos.
- Progreso de aprendizaje, mensajes locales y palabras todavía no publicadas: siguen siendo locales en el navegador.
- Las palabras publicadas que ya están en `data/words.json` siguen leyéndose desde GitHub Pages.

Los avatares, banners y el fondo personalizado se guardan como imágenes comprimidas en la fila del perfil. Mantén imágenes razonablemente pequeñas.

## Seguridad

La clave `anon/public` está diseñada para estar en el frontend. La seguridad depende de las políticas RLS incluidas en `supabase_setup.sql`: todos los usuarios autenticados pueden consultar perfiles, pero cada cuenta solo puede modificar su propia fila. No pongas nunca la clave `service_role` en `js/store.js`.


## Generador de ejercicios
La pestaña **Ejercicios** permite seleccionar días publicados y generar fichas de traducción. Para imprimir o guardar como PDF se abre un documento independiente con estilos A4 propios, evitando que la cabecera y los estilos de la aplicación alteren la maquetación. No requiere cambios en Supabase.
