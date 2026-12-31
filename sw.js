/* Service worker de Asistente Electoral SV: permite instalar la app y usarla sin internet. */
const VERSION = 'aesv-v15';
const APP = 'app-' + VERSION;          // la app y sus datos: se guardan al instalar
const LIBROS = 'libros-v1';            // los PDF: se guardan al abrirlos o con «Descargar libros»
const EXTRA = 'extra-v1';              // fuentes de Google
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/firebase-config.js', 'js/estadisticas.js', 'js/panel.js', 'js/motor.js', 'js/preguntas.js', 'js/caliche.js', 'js/similitud.js', 'js/visor.js', 'js/pdfjs/pdf.min.js', 'js/pdfjs/pdf.worker.min.js',
  'data/aviso.json', 'data/banco_codigo_electoral.json', 'data/banco_conocimientos.json', 'data/banco_constitucion.json',
  'data/casos.json', 'data/claves.json', 'data/libros.json', 'data/pasos.json', 'data/preguntas.json', 'data/sinonimos_globales.json',
  'data/preguntas_respuestas/banco_preguntas_respuestas.json', 'data/preguntas_respuestas/sinonimos_preguntas_respuestas.json', 'data/caliche_sv.json', 'data/departamentos_sv.json', 'data/roles_demo.json',
  'img/isotipo_02.png', 'img/logo_full_color_02.png',
  'img/equipo/rodrigo_penate.jpg', 'img/equipo/oscar_paredes.jpg', 'img/equipo/carlos_mojaras.jpg', 'img/equipo/eduardo_abrego.jpg', 'img/equipo/ramon_recinos.jpg', 'img/miniatura_playlist_1.png', 'img/miniatura_playlist_2.png', 'img/miniatura_playlist_3.png',
  'img/iconos/icono-192.png', 'img/iconos/icono-512.png', 'img/iconos/icono-maskable-512.png', 'img/iconos/apple-touch-icon.png', 'img/iconos/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('app-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fuentes de Google: usar la guardada y actualizar en segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(EXTRA).then(async c => {
      const hit = await c.match(req);
      const red = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || red;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;     // YouTube, WhatsApp, correo: siempre por internet

  // PDF: primero el guardado; si no está, se descarga completo y se guarda
  if (url.pathname.endsWith('.pdf')) {
    e.respondWith(caches.open(LIBROS).then(async c => {
      const hit = await c.match(url.pathname);
      if (hit) return hit;
      const r = await fetch(url.pathname);
      if (r.ok && r.status === 200) c.put(url.pathname, r.clone());
      return r;
    }));
    return;
  }

  // La app y los datos: internet primero (para recibir actualizaciones) y, sin conexión, la copia guardada
  e.respondWith(
    fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(APP).then(c => c.put(req, copia)); }
      return r;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});

// Descargar todos los libros para usarlos sin internet (lo pide el botón de Ajustes)
self.addEventListener('message', (e) => {
  if (!e.data || e.data.tipo !== 'descargarLibros') return;
  const ids = e.data.ids || [];
  e.waitUntil((async () => {
    const c = await caches.open(LIBROS);
    let hechos = 0;
    for (const id of ids) {
      const u = new URL('libros/' + id + '.pdf', self.registration.scope).pathname;
      try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (err) {}
      hechos++;
      const cs = await self.clients.matchAll();
      cs.forEach(cl => cl.postMessage({ tipo: 'progresoLibros', hechos, total: ids.length }));
    }
  })());
});
