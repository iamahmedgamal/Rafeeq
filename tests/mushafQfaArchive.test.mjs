import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQfaZip, zipFetch } from './qfaZipFixture.mjs'

// «المصحف نفسه ناخده من اللي انت بتقول عليه ده، لأن ده اللي فيه صور بالصورة». The reader takes its page from
// the same archive Quran for Android ships: one zip of PNG pages, read by byte range. These tests hold that
// reader to the archive's real shape - a central directory, a local header, one range per page - and to the
// refusals that keep a half-answer off the screen.

const realFetch = globalThis.fetch
const realCaches = globalThis.caches
// One archive for the file: the reader keeps the directory for six hours per URL, which is the point of it, so
// every test here reads the same listing and the same offsets.
const ZIP = buildQfaZip([1, 2, 3, 604])

const withNetwork = async (zip, body) => {
  const calls = []
  globalThis.fetch = zipFetch(zip, calls)
  try {
    return await body(calls)
  } finally {
    globalThis.fetch = realFetch
  }
}

test('the directory is read from the tail of the archive, one request, and lists every page', async () => {
  const { qfaIndex } = await import('../src/utils/mushafCache.js')
  await withNetwork(ZIP, async calls => {
    const pages = await qfaIndex(1280)
    assert.deepEqual([...pages.keys()].sort((a, b) => a - b), [1, 2, 3, 604])
    assert.equal(calls.length, 1, 'one tail request is enough when the directory sits inside it')
    assert.match(calls[0].range, /^bytes=-\d+$/)
    assert.equal(pages.get(604).method, 0)
  })
})

test('a page is the local header plus its own byte range, and comes back as a PNG', async () => {
  const { qfaPageBlob } = await import('../src/utils/mushafCache.js')
  await withNetwork(ZIP, async calls => {
    const blob = await qfaPageBlob(2)
    assert.equal(blob.type, 'image/png')
    assert.ok(blob.size > 3000)
    const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
    assert.deepEqual([...head], [0x89, 0x50, 0x4e, 0x47])
    const ranged = calls.filter(c => /^bytes=\d+-\d+$/.test(c.range))
    assert.ok(ranged.length >= 2, 'header then body')
    const sizes = ranged.map(c => {
      const [, a, b] = /^bytes=(\d+)-(\d+)$/.exec(c.range)
      return Number(b) - Number(a) + 1
    })
    assert.ok(sizes.every(n => n < 20000), 'no request pulls more than the page it needs')
  })
})

test('a host that answers 200 with the whole archive is refused, not downloaded', async () => {
  const { qfaPageBlob } = await import('../src/utils/mushafCache.js')
  globalThis.fetch = async () => new Response(ZIP, { status: 200 })
  try {
    await assert.rejects(() => qfaPageBlob(1), /qfa-range-200/)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a range that is not a PNG is refused instead of shown', async () => {
  const { qfaPageBlob } = await import('../src/utils/mushafCache.js')
  // Same archive and the same offsets, but one member's bytes are an HTML error page, which is what a broken
  // CDN edge returns in the middle of a range.
  const broken = Buffer.from(ZIP)
  const html = Buffer.from('<html>not the page</html>'.padEnd(4200, ' '))
  const { qfaIndex } = await import('../src/utils/mushafCache.js')
  const index = await withNetwork(ZIP, async () => qfaIndex(1280))
  html.copy(broken, index.get(604).offset + 30 + Buffer.byteLength('width_1280/page604.png'))
  await withNetwork(broken, async () => {
    await assert.rejects(() => qfaPageBlob(604), /qfa-not-png/)
  })
})

test('a page the directory does not list is refused by name', async () => {
  const { qfaPageBlob } = await import('../src/utils/mushafCache.js')
  await withNetwork(ZIP, async () => {
    await assert.rejects(() => qfaPageBlob(500), /qfa-page-missing/)
  })
})

test('the archive page is what the cache keeps, and it is the only thing a download counts as present', async () => {
  const { downloadMushafRange, isMushafPageCached, qfaCacheKeyUrl, mushafCacheKeyUrl } = await import('../src/utils/mushafCache.js')
  const entries = new Map()
  globalThis.caches = { open: async () => ({ match: async k => entries.get(typeof k === 'string' ? k : k.url), put: async (k, v) => { entries.set(typeof k === 'string' ? k : k.url, v) }, delete: async k => { entries.delete(typeof k === 'string' ? k : k.url) }, keys: async () => [...entries.keys()].map(url => ({ url })) }), delete: async () => true }
  try {
    await withNetwork(ZIP, async () => {
      await downloadMushafRange(1, 3, null, null, { attempts: 1 })
    })
    assert.deepEqual([...entries.keys()].sort(), [1, 2, 3].map(p => qfaCacheKeyUrl(p)).sort())
    assert.ok(await isMushafPageCached(2))
    assert.ok(!entries.has(mushafCacheKeyUrl(2)), 'no SVG copy is written beside the archive page')
    const stored = entries.get(qfaCacheKeyUrl(2))
    assert.equal(stored.headers.get('content-type'), 'image/png')
    assert.ok((await stored.blob()).size > 3000)
  } finally {
    globalThis.caches = realCaches
  }
})
