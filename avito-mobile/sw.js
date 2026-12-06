const CACHE_NAME = 'avito-pult-mobile-v1';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const scope = self.registration.scope;
    const core = [
      new URL('./', scope).href,
      new URL('index.html', scope).href,
      new URL('manifest.webmanifest', scope).href,
      new URL('icons/icon-192.png', scope).href,
      new URL('icons/icon-512.png', scope).href,
      new URL('icons/apple-touch-icon.png', scope).href
    ];
    await cache.addAll(core);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('avito-pult-mobile-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') return caches.match(new URL('index.html', self.registration.scope).href);
      throw error;
    }
  })());
});
