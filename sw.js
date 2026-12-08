// Guarda la app en el celular para que funcione sin internet.
// IMPORTANTE: al publicar cambios, sube el número de CACHE para que el
// celular descargue la versión nueva.
importScripts('./sw-archivos.js'); // dibujos, miniaturas, avatares y catálogo (lo genera tools/preparar_dibujos.py)
const CACHE = 'colorin-v2';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/fuentes/nunito.woff2',
  './sw-archivos.js',
  './js/app.js',
  './js/brush.js',
  './js/colors.js',
  './js/fill.js',
  './js/history.js',
  './js/mask.js',
  './js/painter.js',
  './js/pantallas.js',
  './js/rutas.js',
  './js/storage.js',
  './js/zoom.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...FILES, ...self.ARCHIVOS_DIBUJOS].map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
