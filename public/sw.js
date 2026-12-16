const APP_CACHE = 'rafeeq-v2_456-app'
// Previous app cache purged on activate: rafeeq-v2_399-app
const LEGACY_APP_CACHES = ['rafeeq-v2_400-app', 'rafeeq-v2_398-app', 'rafeeq-v2_399-app', 'rafeeq-v2_388-app', 'rafeeq-v2_380-app', 'rafeeq-v2_379-app', 'rafeeq-v2_305-app', 'rafeeq-v2_301-app', 'rafeeq-v2_300-app', 'rafeeq-v2_299-app', 'rafeeq-v2_298-app', 'rafeeq-v2_297-app', 'rafeeq-v2_296-app', 'rafeeq-v2_295-app', 'rafeeq-v2_291-app', 'rafeeq-v2_270-app', 'rafeeq-v2_220-app', 'rafeeq-v2_200-app', 'rafeeq-v2_100-app', 'rafeeq-v2_000-app', 'rafeeq-v1_700-app', 'rafeeq-v1_680-app', 'rafeeq-v1_01-app']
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
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => LEGACY_APP_CACHES.includes(key)).map(key => caches.delete(key)))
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

  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/version.json') return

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
