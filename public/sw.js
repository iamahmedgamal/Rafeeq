const APP_CACHE = 'rafeeq-v2_493-app'
// Must match MUSHAF_CACHE_NAME in src/utils/mushafCache.js
const MUSHAF_CACHE = 'rafeeq-mushaf-v12_1'

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE)
    const page = await fetch('/', { cache: 'reload' })
    if (!page.ok) throw new Error('Rafeeq app shell is unavailable')
    const html = await page.clone().text()
    const assets = [...new Set(Array.from(
      html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g),
      match => match[1]
    ))]
    await cache.addAll([...assets, '/icon.svg', '/manifest.json'])
    await cache.put('/', page)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Ahmed 17 Dec: the cache name carries the build number, so a hand-kept list of previous names can only ever
    // name the releases someone remembered to add — and a cache left behind is a browser that keeps serving a
    // bundle nobody shipped any more. Keep the two live caches, drop every other rafeeq cache.
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith('rafeeq-') && key !== APP_CACHE && key !== MUSHAF_CACHE).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', e => {
  const r = e.request
  if (r.method !== 'GET' || r.headers.has('range')) return
  const url = new URL(r.url)

  // Mushaf SVG/PNG pages: cache-first, kept for offline reading.
  if (
    (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('MushafDatabase-Ligature-Based-SVG')) ||
    (url.hostname === 'files.quran.app' && url.pathname.includes('/hafs/madani/width_')) ||
    (url.hostname === 'cdn.islamic.network' && url.pathname.includes('/quran/images/'))
  ) {
    e.respondWith(
      caches.open(MUSHAF_CACHE).then(async cache => {
        const hit = await cache.match(r)
        if (hit) return hit
        const net = await fetch(r)
        if (net.ok) await cache.put(r, net.clone()).catch(() => {})
        return net
      })
    )
    return
  }

  // Release/build probes and legal/deletion pages must be network-owned even on an offline app host.
  // CacheStorage does not automatically honour Cache-Control: no-store. Returning here prevents an
  // old policy/deletion page (or the app shell) from masquerading as the current public document.
  const networkOnly = url.pathname === '/version.json' || url.pathname === '/build-info.json' ||
    /^\/(?:en\/)?(?:privacy(?:-play(?:-en)?)?|delete-account(?:-play)?)(?:\.html)?\/?$/.test(url.pathname)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || networkOnly) return

  // Vite hashes build assets, so a cache hit already matches the requested content.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith((async () => {
      const cache = await caches.open(APP_CACHE)
      const hit = await cache.match(r)
      if (hit) return hit
      const response = await fetch(r)
      if (response.ok && response.status !== 206) await cache.put(r, response.clone()).catch(() => {})
      return response
    })())
    return
  }

  e.respondWith((async () => {
    const cache = await caches.open(APP_CACHE)
    try {
      const response = await fetch(r)
      if (response.ok && response.status !== 206) await cache.put(r, response.clone()).catch(() => {})
      return response
    } catch {
      const hit = await cache.match(r)
      if (hit) return hit
      if (r.mode === 'navigate') return (await cache.match('/')) || Response.error()
      return Response.error()
    }
  })())
})
