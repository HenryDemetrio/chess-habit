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
      const url = new URL(req.url)
      if (url.pathname.startsWith('/voice/') || url.pathname.startsWith('/engine/')) {
        const hit = await cache.match(url.href)
        // Cache the complete file, even when Safari first requests bytes 0-1.
        const response = hit || (await fetch(url.href))
        if (!response.ok || response.headers.get('content-type')?.includes('text/html'))
          return new Response(null, { status: 404 })
        if (!hit) await cache.put(url.href, response.clone()).catch(() => {})
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '')
        if (!range) return response
        const blob = await response.blob()
        const start = Number(range[1]),
          end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1
        if (start > end)
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': 'bytes */' + blob.size },
          })
        return new Response(blob.slice(start, end + 1), {
          status: 206,
          headers: {
            'Content-Type': blob.type,
            'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(end - start + 1),
          },
        })
      }
      // Assets are identical for all same-origin clients, including CORS module requests.
      return (
        (await cache.match(req.mode === 'navigate' ? '/index.html' : req, { ignoreVary: true })) ||
        fetch(req)
      )
    })(),
  )
})
