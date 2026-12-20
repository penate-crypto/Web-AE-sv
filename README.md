# Asistente Electoral SV — versión web

Sitio estático (HTML, CSS y JavaScript). No necesita servidor de aplicaciones ni base de datos.

## Cómo publicarlo
1. Suba **todo el contenido de esta carpeta** a su alojamiento (la carpeta raíz del sitio debe contener `index.html`).
2. Abra la dirección del sitio. Debe abrirse por `https://` (no con doble clic al archivo), porque el sitio lee los archivos de `data/`.

## Qué contiene
- `index.html`, `css/app.css`, `js/app.js`: la interfaz (teléfono = igual que el APK; tableta/PC = diseño horizontal con menú lateral y el asistente siempre visible a la derecha desde 1200 px).
- `js/motor.js`: el mismo buscador de la app, traducido a JavaScript (probado contra la app: 533 de 533 consultas con resultado idéntico).
- `data/`: bancos de conocimiento, Código Electoral, Constitución, sinónimos, 125 preguntas del test, 208 preguntas y respuestas para el asistente, Paso a paso, libros, casos, aviso legal y `claves.json` (solo huellas SHA-256 de los códigos, como el `keys.db` del APK).
- `libros/`: los 12 PDF de la biblioteca. `img/`: logos y miniaturas de la Videoteca.

## Diferencias con el APK
- La activación se guarda en el navegador de cada persona. Sin servidor, un mismo código no puede marcarse como "usado" entre distintos equipos.
- El dictado por voz usa el reconocimiento del navegador (Chrome/Edge); "escuchar respuesta" usa la voz del navegador.
- Los PDF se abren en una pestaña nueva con el visor del navegador.

## Instalar como app (PWA)
- **Android (Chrome) y PC (Chrome/Edge):** aparece el aviso «Instale la app» y el botón en el menú y en Ajustes. También desde el menú del navegador → «Instalar app».
- **iPhone/iPad (Safari):** Compartir → «Agregar a pantalla de inicio» (la app muestra estas instrucciones).
- Sin internet funcionan la app, Urnita, el Test y el Paso a paso. Los PDF quedan guardados al abrirlos, o todos de una vez con **Ajustes → Libros sin internet → Descargar**. La Videoteca necesita internet.
- Al publicar cambios, sube el número de `VERSION` en `sw.js` para que los teléfonos reciban la actualización.

## Asistente: lenguaje cotidiano y pruebas
- `data/caliche_sv.json` + `js/caliche.js`: traduce el caliche salvadoreño de la consulta (bolo, pisto, fierro, cipote, chamba…), agrega frases de apoyo a las situaciones y reglas de combinación. Trabaja sobre copias en memoria: no cambia `banco_conocimientos.json` ni `sinonimos_globales.json`.
- `js/similitud.js`: segunda opinión por similitud de palabras que se suma a los puntos de coincidencia del motor (peso 60).
- El chat muestra solo la consulta actual y la respuesta desde arriba.
- `pruebas/`: baterías de consultas de personas sin conocimiento electoral. `node pruebas/evaluar.js consultas_final.json` mide aciertos; `node pruebas/regresion.js` revisa que nada de lo anterior se rompa.
