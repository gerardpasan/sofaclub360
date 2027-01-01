# SofaClub360

Series y películas vistas y pendientes, en listas compartidas con tu gente. Gratis, en español y sin cuentas. Parte de la familia [Appsis360](https://appsis360.com).

- Dirección: https://sofaclub360.appsis360.com/
- Manual: https://appsis360.com/apps/sofaclub360/manual/

## Qué hace

- Listas compartidas por enlace secreto: se ven y se actualizan al momento en todos los dispositivos, y se pueden usar sin conexión.
- Cada persona: nota de 1 a 5, comentario, fecha, dónde la vio y capítulos vistos.
- «¿Qué vemos esta noche?»: propone algo pendiente que no haya visto nadie de los que están.
- Mi ranking: tus notas de todas tus listas. Se puede compartir con un enlace que solo deja mirar, con o sin comentarios.
- Ejemplo con títulos y personas inventados, que nunca sale del dispositivo.

## Archivos

- `index.html`, `app.css`, `app.js`: la app. `ejemplo.js`: datos de ejemplo. `sw.js`: uso sin conexión.
- `aviso360.js`, `privacidad360.js`, `uso360.js`: piezas comunes de la familia 360.
- `supabase.sql`: tablas y funciones `sc360_`. `sc360-tmdb-index.ts`: función del servidor que consulta TMDB.
- `fuentes/`: Figtree y Bricolage Grotesque, con licencia OFL.

## Seguridad

- RLS en todas las tablas y sin acceso directo: la app solo usa funciones que comprueban código y clave. De las claves se guarda la huella.
- El token de TMDB es un secreto de Supabase (`TMDB_TOKEN`). Nunca va en este repositorio.
- CSP estricta, sin código ni estilos en línea. Lo único externo son los carteles, que vienen de `image.tmdb.org`.
- Todo texto de fuera se escapa al mostrarse.
- Quien tiene el enlace de una lista puede verla y cambiarla, también borrarla. Se puede cambiar el enlace.
- Las listas que nadie abre en 18 meses se borran solas.

## Publicar una versión

Subir a la vez la versión en `app.js` (`VERSION` y `FECHA`), `sw.js`, `novedades.json`, y los `?v=` y `data-version` de `index.html`.

## Atribución

Este producto usa la API de TMDB, pero TMDB no lo respalda ni lo certifica. Los datos de plataformas son de JustWatch.

## Historial de versiones

- **1.0.1** (01/01/2027): resumen sin cortes y plataformas sin repetir.
- **1.0.0** (01/01/2027): primera versión.
