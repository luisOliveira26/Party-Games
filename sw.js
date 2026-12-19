const CACHE_NAME = 'party-hub-v11.0';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './escala.js',
  './avalon.js',
  './impostor.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/party/verde/portugal.json',
  './data/party/verde/comida.json',
  './data/party/verde/memes.json',
  './data/party/verde/cultura_pop.json',
  './data/party/verde/dia_a_dia.json',
  './data/party/amarelo/portugal.json',
  './data/party/amarelo/comida.json',
  './data/party/amarelo/memes.json',
  './data/party/amarelo/cultura_pop.json',
  './data/party/amarelo/dia_a_dia.json',
  './data/party/azul/portugal.json',
  './data/party/azul/comida.json',
  './data/party/azul/memes.json',
  './data/party/azul/cultura_pop.json',
  './data/party/azul/dia_a_dia.json',
  './data/party/rosa/portugal.json',
  './data/party/rosa/comida.json',
  './data/party/rosa/memes.json',
  './data/party/rosa/cultura_pop.json',
  './data/party/rosa/dia_a_dia.json',
  './data/party/roxo/portugal.json',
  './data/party/roxo/comida.json',
  './data/party/roxo/memes.json',
  './data/party/roxo/cultura_pop.json',
  './data/party/roxo/dia_a_dia.json',
  './data/escala/imperdoavel.json',
  './data/escala/dia_a_dia.json',
  './data/escala/comida.json',
  './data/escala/festas.json',
  './data/escala/memes.json',
  './data/escala/cultura_pop.json',
  './data/impostor/comida.json',
  './data/impostor/memes.json',
  './data/impostor/quotidiano.json',
  './data/impostor/cultura.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for JSON data so updated card decks load when online, fallback to cache offline
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first with background update for static shell assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
