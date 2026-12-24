const CACHE_NAME = 'party-hub-v16';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './escala.js',
  './avalon.js',
  './impostor.js',
  './duelos.js',
  './cadeia5s.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/party/verde/animais.json',
  './data/party/verde/comida.json',
  './data/party/verde/cultura_geral.json',
  './data/party/verde/desporto_desenho.json',
  './data/party/verde/dia_a_dia.json',
  './data/party/verde/bonus_facil_desenho.json',
  './data/party/verde/bonus_dificil_desenho.json',
  './data/party/verde/verbos_acoes.json',
  './data/party/amarelo/animais.json',
  './data/party/amarelo/comida.json',
  './data/party/amarelo/cultura_geral.json',
  './data/party/amarelo/desporto.json',
  './data/party/amarelo/dia_a_dia.json',
  './data/party/amarelo/bonus_facil_mimica.json',
  './data/party/amarelo/bonus_dificil_mimica.json',
  './data/party/amarelo/verbos_acoes.json',
  './data/party/azul/animais.json',
  './data/party/azul/comida.json',
  './data/party/azul/cultura_geral.json',
  './data/party/azul/desporto.json',
  './data/party/azul/dia_a_dia.json',
  './data/party/azul/bonus_facil_perguntas.json',
  './data/party/azul/bonus_dificil_perguntas.json',
  './data/party/azul/verbos_acoes.json',
  './data/party/rosa/animais.json',
  './data/party/rosa/comida.json',
  './data/party/rosa/cultura_geral.json',
  './data/party/rosa/desporto.json',
  './data/party/rosa/dia_a_dia.json',
  './data/party/rosa/bonus_facil_palavras_proibidas.json',
  './data/party/rosa/bonus_dificil_palavras_proibidas.json',
  './data/party/rosa/verbos_acoes.json',
  './data/party/roxo/animais.json',
  './data/party/roxo/comida.json',
  './data/party/roxo/cultura_geral.json',
  './data/party/roxo/dia_a_dia.json',
  './data/party/roxo/pessoas.json',
  './data/party/roxo/bonus_facil_quem_sou_eu.json',
  './data/party/roxo/bonus_dificil_quem_sou_eu.json',
  './data/party/roxo/verbos_acoes.json',
  './data/escala/imperdoavel.json',
  './data/escala/dia_a_dia.json',
  './data/escala/comida.json',
  './data/escala/festas.json',
  './data/escala/memes.json',
  './data/escala/cultura_pop.json',
  './data/impostor/comida.json',
  './data/impostor/memes.json',
  './data/impostor/quotidiano.json',
  './data/impostor/cultura.json',
  './data/duelos/minijogos.json',
  './data/duelos/curses.json',
  './data/duelos/categorias.json',
  './data/cadeia-5s/comida.json',
  './data/cadeia-5s/quotidiano.json',
  './data/cadeia-5s/portugal.json',
  './data/cadeia-5s/cultura.json',
  './data/cadeia-5s/natureza.json',
  './data/cadeia-5s/familia.json',
  './data/cadeia-5s/amigos_20.json',
  './data/cadeia-5s/modificadores.json'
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
