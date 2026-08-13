const CACHE_NAME = 'v1';
const ASSETS = [
  './',
  './index.html',
  './src/styles/styles.css',
  './src/scripts/index.js',
  './src/scripts/canvas.js',
  './src/scripts/config.js',
  './src/scripts/file-handler.js',
  './src/scripts/pixel-editor.js',
  './src/scripts/skin-processor.js',
  './src/scripts/ui.js',
  './src/scripts/utils.js',
  './assets/images/favicon.png',
  './assets/images/Template_Shirt.png',
  './assets/images/Template_Pants.png',
  './manifest.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((cached) => cached || fetch(e.request)));
});
