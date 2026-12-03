// Service worker de StatsHub Deportivo: permite instalar la app y abrirla aunque falle la conexión.
// Estrategia: primero la red; si no hay conexión, se usa la última copia guardada.
// Al cambiar el nombre de la caché, la versión anterior se borra al activarse este service worker.
const CACHE = 'statshub-v2';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // La página principal se revalida siempre con el servidor (cache: 'no-cache'): así, tras un despliegue,
  // se carga la versión nueva y no una copia que el navegador guardó por su cuenta. Los archivos de
  // assets/ llevan un hash en el nombre, por lo que nunca quedan desactualizados.
  const fresh = request.mode === 'navigate' ? new Request(request, { cache: 'no-cache' }) : request;

  event.respondWith(
    fetch(fresh)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('/index.html'))),
  );
});
