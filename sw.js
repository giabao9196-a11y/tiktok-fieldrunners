const CACHE_NAME = 'live-gift-defense-v3';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './src/config.js',
  './src/dlc.js',
  './src/story.js',
  './src/storage.js',
  './src/audio.js',
  './src/pathfinding.js',
  './src/sprites.js',
  './src/editor.js',
  './src/game.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/maps/grasslands.jpg',
  './assets/maps/crossroads.jpg',
  './assets/maps/studio.jpg',
  './assets/maps/portal.jpg',
  './assets/maps/lava.jpg',
  './assets/maps/citadel.jpg',
  './assets/maps/colosseum.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
