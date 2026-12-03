// Change VERSION à chaque mise en ligne pour purger l'ancien cache.
const VERSION = 'v7';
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
      .then(keys => Promise.all(keys.filter(k => k.startsWith('bsc-fighter-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord : les joueurs reçoivent toujours la dernière version en ligne,
// et la copie en cache ne sert que hors connexion.
function networkFirst(req) {
  // Mise à jour forcée : le serveur ou rien, jamais la copie hors ligne,
  // sinon le jeu effacerait son cache en croyant avoir été mis à jour.
  if (req.cache === 'reload') return fetch(req);
  // 'no-cache' : revalide auprès du serveur au lieu de resservir la copie HTTP
  // du navigateur (GitHub Pages l'autorise pendant 10 minutes).
  return fetch(req, { cache: 'no-cache' })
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
