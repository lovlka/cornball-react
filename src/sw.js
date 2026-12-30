/*
 * The service worker: keeps the whole game in a cache, so it opens without a connection.
 * `scripts/service-worker.ts` puts CACHE and FILES in front of this at build time.
 *
 * There is no skipWaiting: a page that is open keeps the version it was loaded with, chunks
 * loaded later included. A new version takes over once every tab with the old one is closed.
 */
self.addEventListener('install', (event) => {
  // `no-cache` asks the server whether a file has changed, whatever the browser has stored.
  const requests = FILES.map((file) => new Request(file, { cache: 'no-cache' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)))));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) {
    return;
  }
  // The query is ignored so that /?seed=1 is found as the page it is.
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(request, { ignoreSearch: true, ignoreVary: true }))
    .then((cached) => cached ?? fetch(request)));
});
