/* Keeps the home page for use without internet; with internet the newest page always wins. Each app has its own worker. */
const CACHE = 'fun-home', FILES = ['./', 'manifest.webmanifest', 'home/icon-192.png', 'songs/assets/icons/icon-192.png', 'songs/assets/fonts/bricolage.woff2'], MINE = FILES.map(file => new URL(file, self.registration.scope).href);
self.addEventListener('install', event => { self.skipWaiting(); event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' }))))); });
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
    const url = event.request.url.split(/[?#]/)[0].replace(/\/index\.html$/, '/'); if (event.request.method !== 'GET' || !MINE.includes(url)) return;
    event.respondWith(caches.open(CACHE).then(async cache => { try { const answer = await fetch(event.request); if (answer.ok) event.waitUntil(cache.put(url, answer.clone())); return answer; } catch (error) { const kept = await cache.match(url); if (kept) return kept; throw error; } }));
});
