import test from 'node:test'
import assert from 'node:assert/strict'

// «صفحة الفاتحة نصها فاضي في النص ومش صفحة كاملة». In a browser the archive cannot be read at all: files.quran.app
// sends no CORS header, so the byte-range request that the app makes on Android is refused before it leaves, and
// the reader fell through to the SVG page and cropped it. The same host serves each page as its own PNG, and an
// <img> needs no permission to show one, so a browser reads that address instead - the whole page, never cropped.

const realFetch = globalThis.fetch
const realCaches = globalThis.caches

const fakeCaches = () => {
  const entries = new Map()
  return {
    entries,
    open: async () => ({
      match: async k => entries.get(String(k)),
      put: async (k, v) => { entries.set(String(k), v) },
      delete: async k => entries.delete(String(k))
    }),
    delete: async () => true
  }
}

const pngResponse = () => ({ ok: false, type: 'opaque', status: 0, clone() { return this } })

test('a browser reads the page the host publishes as a PNG, whole and uncropped', async () => {
  const { fetchAndCacheMushafPage, qfaPngUrl, MUSHAF_CACHE_NAME } = await import('../src/utils/mushafCache.js')
  const caches = fakeCaches()
  globalThis.caches = caches
  const asked = []
  globalThis.fetch = async (url, init) => {
    asked.push(String(url))
    // The archive: a browser's range request is refused by the host before it is answered.
    if (String(url).endsWith('.zip')) throw new TypeError('Failed to fetch')
    // The page PNG: readable by an <img>, so the host answers, and the answer is opaque to a page script.
    if (String(url) === qfaPngUrl(1)) return pngResponse()
    throw new Error('unexpected ' + url)
  }
  try {
    const page = 1
    const res = await fetchAndCacheMushafPage(page)
    assert.equal(res.blobUrl, qfaPngUrl(page), 'the reader paints the host page itself')
    assert.equal(res.source, 'qfa-png')
    assert.match(res.blobUrl, /^https:\/\/files\.quran\.app\/hafs\/madani\/width_\d+\/page001\.png$/)
    assert.equal(res.topSurah, 1, 'the surah is known without reading the page')
    assert.ok(caches.entries.has(qfaPngUrl(page)), 'the page is kept for offline reading under the address asked for')
    assert.ok(asked.some(u => u.endsWith('.zip')), 'the archive was still tried first, for the app that can read it')

    // A second open is answered from the cache: no second network request for the same page.
    const before = asked.length
    const again = await fetchAndCacheMushafPage(page)
    assert.equal(again.blobUrl, qfaPngUrl(page))
    assert.equal(again.fromCache, true)
    assert.equal(asked.length, before, 'a page already stored is not fetched again')
  } finally {
    globalThis.fetch = realFetch
    globalThis.caches = realCaches
  }
})

test('a page that never arrives still falls back, and never paints a cropped page in a browser', async () => {
  const { fetchAndCacheMushafPage } = await import('../src/utils/mushafCache.js')
  globalThis.caches = fakeCaches()
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  try {
    await assert.rejects(() => fetchAndCacheMushafPage(2), 'no page is better than the wrong page')
  } finally {
    globalThis.fetch = realFetch
    globalThis.caches = realCaches
  }
})
