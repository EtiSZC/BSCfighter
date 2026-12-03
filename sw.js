// Change VERSION à chaque mise en ligne pour purger l'ancien cache.
const VERSION = 'v3';
const CACHE = 'bsc-fighter-' + VERSION;
const PHASER = 'https://cdnjs.cloudflare.com/ajax/libs/phaser/3.60.0/phaser.min.js';
const ASSETS = ['./', './index.html', PHASER];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord : les joueurs reçoivent toujours la dernière version en ligne,
// et la copie en cache ne sert que hors connexion.
function networkFirst(req) {
  return fetch(req)
    .then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    })
    .catch(() => caches.match(req).then(r => r || caches.match('./')));
}

// Cache d'abord : pour Phaser, dont l'URL est versionnée et ne change jamais.
function cacheFirst(req) {
  return caches.match(req).then(r => r || fetch(req));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const sameOrigin = new URL(req.url).origin === self.location.origin;
  e.respondWith(sameOrigin ? networkFirst(req) : cacheFirst(req));
});
