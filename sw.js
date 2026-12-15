importScripts('./release.js');
const PREFIX = 'eng-songs-', CACHE = PREFIX + self.ENG_RELEASE.version;
self.addEventListener('install', event => { self.skipWaiting(); event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(self.ENG_RELEASE.files.map(url => new Request(url, { cache: 'reload' }))))); });
self.addEventListener('activate', event => event.waitUntil((async () => { for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key); await self.clients.claim(); })()));
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url); if (event.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
    event.respondWith((async () => { const cache = await caches.open(CACHE); return await (event.request.mode === 'navigate' ? cache.match('index.html') : cache.match(event.request, { ignoreSearch: true })) || fetch(event.request); })());
});
