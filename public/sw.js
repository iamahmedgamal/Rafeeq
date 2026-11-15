const APP_CACHE = 'rafeeq-v10-app'
const MUSHAF_CACHE = 'rafeeq-mushaf-v10'

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(APP_CACHE).then(c => c.addAll(['/', '/icon.svg', '/brand-lockup.svg', '/manifest.json']))
  )
  self.skipWaiting()
})

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== APP_CACHE && k !== MUSHAF_CACHE).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', e => {
  const r = e.request
  if (r.method !== 'GET') return
  const url = new URL(r.url)

  // Cache-first for Mushaf SVG pages from jsDelivr so downloaded pages work 100% offline
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('MushafDatabase-Ligature-Based-SVG')) {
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

  e.respondWith(
    fetch(r)
      .then(res => {
        const cp = res.clone()
        caches.open(APP_CACHE).then(c => c.put(r, cp))
        return res
      })
      .catch(() => caches.match(r).then(m => m || caches.match('/')))
  )
})
