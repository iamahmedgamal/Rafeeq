const APP_CACHE = 'rafeeq-v2_280-app'
// Previous app cache purged on activate: rafeeq-v1_680-app
const LEGACY_APP_CACHES = ['rafeeq-v2_270-app', 'rafeeq-v2_220-app', 'rafeeq-v2_200-app', 'rafeeq-v2_100-app', 'rafeeq-v2_000-app', 'rafeeq-v1_700-app', 'rafeeq-v1_680-app', 'rafeeq-v1_01-app']
// Must match MUSHAF_CACHE_NAME in src/utils/mushafCache.js
const MUSHAF_CACHE = 'rafeeq-mushaf-v12_1'

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(APP_CACHE).then(c => c.addAll(['/', '/icon.svg', '/manifest.json']))
  )
  self.skipWaiting()
})

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== APP_CACHE && k !== MUSHAF_CACHE || LEGACY_APP_CACHES.includes(k)).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', e => {
  const r = e.request
  if (r.method !== 'GET') return
  const url = new URL(r.url)

  // Mushaf SVG/PNG pages: cache-first, kept for offline reading.
  if (
    (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('MushafDatabase-Ligature-Based-SVG')) ||
    (url.hostname === 'cdn.islamic.network' && url.pathname.includes('/quran/images/'))
  ) {
    e.respondWith(
      caches.open(MUSHAF_CACHE).then(async cache => {
        const hit = await cache.match(r)
        if (hit) return hit
        const net = await fetch(r)
        if (net.ok) cache.put(r, net.clone())
        return net
      })
    )
    return
  }

  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // Hashed build assets and audio never change for a given URL: stale-while-revalidate.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/audio/')) {
    e.respondWith(
      caches.open(APP_CACHE).then(async cache => {
        const hit = await cache.match(r)
        const net = fetch(r).then(res => { if (res && res.ok) cache.put(r, res.clone()); return res }).catch(() => null)
        return hit || (await net) || Response.error()
      })
    )
    return
  }

  // Pages and everything else: network-first, cache as offline fallback.
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res && res.ok) {
          const cp = res.clone()
          caches.open(APP_CACHE).then(c => c.put(r, cp))
        }
        return res
      })
      .catch(() => caches.match(r).then(m => m || caches.match('/')))
  )
})
