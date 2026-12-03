const CACHE_NAME = 'agroperda-v5';

// Arquivos locais pré-cacheados para uso offline (os recursos de CDN —
// Tailwind e o ícone — são buscados pela rede quando houver internet).
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/main.js',
  './js/config/culturas.js',
  './js/config/deteccao.js',
  './js/core/image-processing.js',
  './js/core/blob-detection.js',
  './js/core/perspective.js',
  './js/core/markers.js',
  './js/services/detector.js',
  './js/services/calculations.js',
  './js/services/exporter.js',
  './js/ui/estado.js',
  './js/ui/dom.js',
  './js/ui/canvas.js',
  './js/ui/imagem-exemplo.js',
  './js/ui/controls.js',
  './js/utils/format.js',
];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // ativa a nova versão imediatamente
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

// Remove caches antigos quando uma nova versão assume
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network-first para navegação (HTML), cache-first para os demais assets.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const isHTML = req.mode === 'navigate' || req.destination === 'document';
  if (isHTML) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return resp;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
    );
  } else {
    event.respondWith(caches.match(req).then((r) => r || fetch(req)));
  }
});
