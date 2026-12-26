/* Généré par scripts/build-sw.mjs — ne pas modifier à la main. */
const VERSION = "abri-0.1.0-9630a76f";
const PRECACHE = [
  "./",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon.svg",
  "assets/icons/maskable-512.png",
  "assets/icons/maskable.svg",
  "css/base.css",
  "css/print.css",
  "css/tokens.css",
  "features/eau/eau-calc.js",
  "features/eau/eau.css",
  "features/eau/eau.js",
  "features/energie/energie-calc.js",
  "features/energie/energie.css",
  "features/energie/energie.js",
  "features/guides/data-contexte.js",
  "features/guides/data-vital.js",
  "features/guides/guides.css",
  "features/guides/guides.js",
  "features/plan/plan.css",
  "features/plan/plan.js",
  "features/radio/morse.js",
  "features/radio/radio.css",
  "features/radio/radio.js",
  "features/rations/rations-calc.js",
  "features/rations/rations.css",
  "features/rations/rations.js",
  "features/reglages/reglages.css",
  "features/reglages/reglages.js",
  "features/stock/stock-calc.js",
  "features/stock/stock.css",
  "features/stock/stock.js",
  "features/urgences/urgences.css",
  "features/urgences/urgences.js",
  "index.html",
  "js/app.js",
  "js/core.js",
  "js/home.js",
  "js/ui.js",
  "manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf('abri-') === 0 && key !== VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match('index.html'))
        .then((hit) => hit || fetch(req))
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'ABRI_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION, precache: PRECACHE.length });
  }
});
