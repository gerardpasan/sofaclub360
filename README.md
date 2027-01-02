# SofaClub360

Series y películas vistas y pendientes, en listas compartidas con tu gente. Gratis, en español y sin cuentas. Parte de la familia [Appsis360](https://appsis360.com).

- Dirección: https://sofaclub360.appsis360.com/
- Manual: https://appsis360.com/apps/sofaclub360/manual/

## Qué hace

- Listas compartidas por enlace secreto: se ven y se actualizan al momento en todos los dispositivos, y se pueden usar sin conexión.
- Cada persona: nota de 1 a 5, comentario, fecha, dónde la vio y capítulos vistos.
- «¿Qué vemos esta noche?»: propone algo pendiente que no haya visto nadie de los que están.
- Descubrir: propuestas según tus notas (se calculan en el dispositivo), novedades en cines y plataformas, y premiadas.
- Mi ranking: tus notas de todas tus listas. Se puede compartir con un enlace que solo deja mirar, con o sin comentarios.
- Avisos en el móvil, para quien los enciende: temporada nueva, propuesta del viernes y ocasiones especiales. Uno al día como mucho.
- Ejemplo con títulos y personas inventados, que nunca sale del dispositivo.

## Archivos

- `index.html`, `app.css`, `app.js`: la app. `ejemplo.js`: datos de ejemplo. `sw.js`: uso sin conexión.
- `aviso360.js`, `colores360.js`, `privacidad360.js`, `uso360.js`: piezas comunes de la familia 360.
- `saludos.js`, `saludo360.js`, `saludo360.css`: saludo del inicio. `qr.js`: códigos QR (qrcode-generator, licencia MIT).
- `premios.js`: premiadas de Goya, Óscar y Emmy. **Se revisa a mano después de cada gala.**
- `supabase.sql`: tablas y funciones `sc360_`. `sc360-tmdb-index.ts`: función del servidor que consulta TMDB. `sc360-push/`: función que envía los avisos; la llama una tarea cada hora.
- `fuentes/`: Figtree y Bricolage Grotesque, con licencia OFL.

## Seguridad

- RLS en todas las tablas y sin acceso directo: la app solo usa funciones que comprueban código y clave. De las claves se guarda la huella.
- El token de TMDB es un secreto de Supabase (`TMDB_TOKEN`). Nunca va en este repositorio.
- Avisos: la clave privada y el código de la tarea están en la base de datos, sin acceso público. Solo se envía a los servicios oficiales de Google, Apple, Mozilla y Microsoft. Se guardan la dirección de avisos, los tipos elegidos, los números de las series seguidas y el título de la semana.
- CSP estricta, sin código ni estilos en línea. Lo único externo son los carteles, que vienen de `image.tmdb.org`.
- Todo texto de fuera se escapa al mostrarse.
- Quien tiene el enlace de una lista puede verla y cambiarla, también borrarla. Se puede cambiar el enlace.
- Las listas que nadie abre en 18 meses se borran solas.

## Publicar una versión

Subir a la vez la versión en `app.js` (`VERSION` y `FECHA`), `sw.js`, `novedades.json`, y los `?v=` y `data-version` de `index.html`.

## Atribución

Este producto usa la API de TMDB, pero TMDB no lo respalda ni lo certifica. Los datos de plataformas son de JustWatch.

## Historial de versiones

- **1.6.1** (02/01/2027): botón de casa en la cabecera y pantalla inicial con tus sofás.
- **1.6.0** (02/01/2027): ranking de las personas del sofá; al tocar un cojín, su lista queda a la vista; series añadidas a Viendo; los huecos del sofá invitan.
- **1.5.0** (02/01/2027): filtros de temática, edad, país y plataforma en «¿Qué vemos esta noche?»; la propuesta enseña edad y plataformas.
- **1.4.0** (02/01/2027): filtros por temática, edad, país, plataforma y actor; edad recomendada; elegir estado al añadir; pie más compacto.
- **1.3.0** (01/01/2027): plataformas de España en las listas, la búsqueda y Descubrir, con alquiler y gratuitas.
- **1.2.0** (01/01/2027): avisos en el móvil. Nombres de plataforma sin espacios sobrantes.
- **1.1.0** (01/01/2027): Descubrir (para ti, novedades y premios), saludos, compartir por WhatsApp y QR, paletas de colores, logo e instalar en la cabecera. El contador ya respeta `?nocontar=1`.
- **1.0.1** (01/01/2027): resumen sin cortes y plataformas sin repetir.
- **1.0.0** (01/01/2027): primera versión.
