// Lets MyPong open without internet. Online, it always tries for the newest version first.
const CACHE = 'mypong-v1';
const FILES = [
  './', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-800-normal.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  // Other projects on this github.io address share the same storage, so only remove our own.
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('mypong-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  const key = request.mode === 'navigate' ? './' : request;
  const fresh = fetch(request.url, { cache: 'no-cache' }).then(async response => {
    if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));

  event.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(key);
    if (!saved) return fresh;
    // On a slow or missing connection, use the saved copy after 2.5 seconds.
    const slow = new Promise(resolve => setTimeout(() => resolve(saved), 2500));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
