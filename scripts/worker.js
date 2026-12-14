const cacheName = 'chess-habit-VERSION'
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(FILES)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k.startsWith('chess-habit-') && k !== cacheName)
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      // Assets are identical for all same-origin clients, including CORS module requests.
      return (
        (await cache.match(req.mode === 'navigate' ? '/index.html' : req, { ignoreVary: true })) ||
        fetch(req)
      )
    })(),
  )
})
