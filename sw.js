// Guarda la app en el teléfono para que abra sin señal.
// Si cambiás cualquier archivo, subí este número: es lo que avisa que hay versión nueva.
const VERSION = 'hierro-v3';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/estilos.css',
  ...['app', 'ajustes', 'calculos', 'cuerpo', 'datos', 'db', 'demo', 'entreno', 'estado', 'graficos', 'hoy', 'informes', 'progreso', 'ui'].map(f => `js/${f}.js`),
  'icons/icono-180.png', 'icons/icono-192.png', 'icons/icono-512.png',
];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' }))))));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hierro-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const guardado = await c.match(e.request, { ignoreSearch: true });
    if (guardado) return guardado;
    try { return await fetch(e.request); }
    catch (err) { if (e.request.mode === 'navigate') return c.match('index.html'); throw err; }
  })());
});
