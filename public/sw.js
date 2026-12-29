// Service worker: network-first navigations, cache-first hashed assets only.
// HTML is never cached, so a deploy can never serve a stale shell that
// references chunks from a previous build.
const CACHE_NAME = 'demo-drive-hub-v5';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_URL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Only handle same-origin requests. Firebase, analytics, and every other
  // external call pass through untouched.
  if (url.origin !== self.location.origin) return;

  // Navigations: network first, offline page only when truly offline.
  // Always resolve with a real Response, never undefined.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match(OFFLINE_URL);
        return offline || new Response('You are offline. Reconnect and try again.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain' },
        });
      })
    );
    return;
  }

  // Hashed build assets and images: cache first, they are immutable.
  const isHashedAsset = url.pathname.startsWith('/_next/static/');
  const isImage = /\.(jpg|jpeg|png|gif|svg|webp|avif|ico)$/.test(url.pathname);
  if (isHashedAsset || isImage) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // Everything else (RSC payloads, API routes, analytics beacons, fonts
  // outside _next/static): network only, never intercepted or cached.
});
