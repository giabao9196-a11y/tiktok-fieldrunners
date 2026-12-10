const CACHE_NAME = 'tiktok-fieldrunners-v7';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './src/config.js',
  './src/story.js',
  './src/storage.js',
  './src/audio.js',
  './src/pathfinding.js',
  './src/sprites.js',
  './src/game.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/maps/custom-ground.jpg',
  './assets/maps/grasslands.jpg',
  './assets/maps/crossroads.jpg',
  './assets/maps/studio.jpg',
  './assets/gifts/rose.webp',
  './assets/gifts/rose_lv2.webp',
  './assets/gifts/rose_lv3.webp',
  './assets/gifts/icecream.webp',
  './assets/gifts/icecream_lv2.webp',
  './assets/gifts/icecream_lv3.webp',
  './assets/gifts/fireworks.webp',
  './assets/gifts/fireworks_lv2.webp',
  './assets/gifts/fireworks_lv3.webp',
  './assets/gifts/galaxy.webp',
  './assets/gifts/galaxy_lv2.webp',
  './assets/gifts/galaxy_lv3.webp',
  './assets/gifts/piggy.webp',
  './assets/gifts/corgi.webp',
  './assets/gifts/panda.webp',
  './assets/gifts/sportscar.webp',
  './assets/gifts/ufo.webp',
  './assets/gifts/whale.webp',
  './assets/gifts/lion.webp',
  './assets/gifts/universe.webp'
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
