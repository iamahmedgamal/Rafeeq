export const MUSHAF_CACHE_NAME = 'rafeeq-mushaf-v12_1'
export const MUSHAF_CDN_REF = 'v1.0.0'
export const MUSHAF_CDN_BASE = `https://cdn.jsdelivr.net/gh/mushafdatabase/MushafDatabase-Ligature-Based-SVG@${MUSHAF_CDN_REF}/svg`
export const MIN_SVG_BYTES = 400

// Official Madinah Mushaf 604-page Juz starting pages
export const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582
]

export const pad3 = n => String(n).padStart(3, '0')
export const mushafSvgUrl = p => `${MUSHAF_CDN_BASE}/${pad3(p)}.svg`

export function isValidMushafSvg(text) {
  if (typeof text !== 'string') return false
  const trimmed = text.trim()
  return trimmed.length >= MIN_SVG_BYTES && trimmed.includes('<svg') && trimmed.includes('</svg>')
}

export async function getCachedMushafBlobUrl(page) {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const res = await cache.match(mushafSvgUrl(page))
    if (!res || !res.ok) return null
    const blob = await res.blob()
    if (blob.size < MIN_SVG_BYTES) {
      await cache.delete(mushafSvgUrl(page))
      return null
    }
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}

export async function fetchAndCacheMushafPage(page, signal) {
  const url = mushafSvgUrl(page)
  const cached = await getCachedMushafBlobUrl(page)
  if (cached) return { ok: true, blobUrl: cached, fromCache: true, cachedStored: true }

  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const text = await res.text()
  if (!isValidMushafSvg(text)) {
    throw new Error('ملف الصفحة تالف أو غير مكتمل')
  }
  const blob = new Blob([text], { type: 'image/svg+xml' })
  let cachedStored = false
  let quotaExceeded = false
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MUSHAF_CACHE_NAME)
      await cache.put(url, new Response(blob, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } }))
      cachedStored = true
    } catch (e) {
      if (e?.name === 'QuotaExceededError' || /quota/i.test(String(e?.message || ''))) {
        quotaExceeded = true
      }
    }
  }
  return { ok: true, blobUrl: URL.createObjectURL(blob), fromCache: false, cachedStored, quotaExceeded }
}

export async function downloadMushafRange(startPage, endPage, onProgress, signal) {
  const from = Math.max(1, Math.min(604, Number(startPage) || 1))
  const to = Math.max(from, Math.min(604, Number(endPage) || from))
  const total = to - from + 1
  let done = 0
  let failed = 0
  let quotaStopped = false

  for (let p = from; p <= to; p++) {
    if (signal?.aborted) break
    try {
      const r = await fetchAndCacheMushafPage(p, signal)
      if (r?.quotaExceeded) {
        quotaStopped = true
        onProgress?.({ done: done + 1, total, current: p, failed, quotaStopped: true })
        break
      }
    } catch {
      failed++
    }
    done++
    onProgress?.({ done, total, current: p, failed, quotaStopped })
  }
  return { done, total, failed, quotaStopped }
}

export async function countCachedMushafPages() {
  if (typeof caches === 'undefined') return 0
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const keys = await cache.keys()
    return keys.length
  } catch {
    return 0
  }
}

export async function getMushafCacheStatus() {
  const cachedPages = await countCachedMushafPages()
  return {
    cacheName: MUSHAF_CACHE_NAME,
    cdnRef: MUSHAF_CDN_REF,
    cachedPages,
    totalPages: 604,
    complete: cachedPages >= 604
  }
}

export async function clearMushafCache() {
  if (typeof caches === 'undefined') return false
  return caches.delete(MUSHAF_CACHE_NAME)
}
