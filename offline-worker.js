// Production build injects the asset list and version. Never cache profiles,
// third-party tiles, place searches, API calls or user-supplied URLs.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('cozyastro-v') && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!files.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const stored = await cache.match(path);
    return stored || fetch(event.request);
  })());
});
