export const MUSHAF_CACHE_NAME = 'rafeeq-mushaf-v10'

// Official Madinah Mushaf 604-page Juz starting pages
export const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582
]

export const pad3 = n => String(n).padStart(3, '0')
export const mushafSvgUrl = p =>
  `https://cdn.jsdelivr.net/gh/mushafdatabase/MushafDatabase-Ligature-Based-SVG@main/svg/${pad3(p)}.svg`

export async function getCachedMushafBlobUrl(page) {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    const res = await cache.match(mushafSvgUrl(page))
    if (!res || !res.ok) return null
    const blob = await res.blob()
    if (blob.size < 400) {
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
  if (cached) return { ok: true, blobUrl: cached, fromCache: true }

  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const text = await res.text()
  if (!text.includes('<svg') || text.length < 400) {
    throw new Error('ملف الصفحة تالف أو غير مكتمل')
  }
  const blob = new Blob([text], { type: 'image/svg+xml' })
  if (typeof caches !== 'undefined') {
    const cache = await caches.open(MUSHAF_CACHE_NAME)
    await cache.put(url, new Response(blob, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } }))
  }
  return { ok: true, blobUrl: URL.createObjectURL(blob), fromCache: false }
}

export async function downloadMushafRange(startPage, endPage, onProgress, signal) {
  const from = Math.max(1, Math.min(604, Number(startPage) || 1))
  const to = Math.max(from, Math.min(604, Number(endPage) || from))
  const total = to - from + 1
  let done = 0
  let failed = 0

  for (let p = from; p <= to; p++) {
    if (signal?.aborted) break
    try {
      await fetchAndCacheMushafPage(p, signal)
    } catch {
      failed++
    }
    done++
    onProgress?.({ done, total, current: p, failed })
  }
  return { done, total, failed }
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

export async function clearMushafCache() {
  if (typeof caches === 'undefined') return false
  return caches.delete(MUSHAF_CACHE_NAME)
}
