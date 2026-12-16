import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_BUSES} from '../src/data/transit.js'
import {validateRefDocs} from '../src/utils/refCache.js'

// The reference cache is read with a document cap and stored under a byte cap. Both were smaller than the transit
// collection (600 documents against 640 rows, 900 KB against 771,963 measured bytes), which would have silently cut
// 40 rows or refused the whole read. This asserts the whole collection passes, so raising the data cannot quietly
// start failing here instead of on a user's phone.
test('the whole transit collection passes the reference-cache document cap', () => {
  const rows = PUBLIC_BUSES.map(row => ({...row, id: row.id || `row_${row.no}`}))
  assert.equal(rows.length, 640)
  assert.equal(validateRefDocs(rows), true)
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length)
})

test('the transit collection fits the cache byte cap with room to grow', () => {
  const rows = PUBLIC_BUSES.map(row => ({...row, id: row.id || `row_${row.no}`}))
  const bytes = Buffer.byteLength(JSON.stringify(rows), 'utf8')
  // 2,000,000 bytes is the cap in src/utils/refCache.js. Measured 2026-12-16: 771,963 bytes for the 640 rows.
  assert.ok(bytes < 2000000, `transit rows serialise to ${bytes} bytes`)
  assert.ok(bytes * 2 < 2000000, 'the cap leaves less than 2x headroom')
})

// The cap is named MAX_BYTES, so it has to be bytes. Arabic is one UTF-16 unit and two UTF-8 bytes per character,
// so the old length check accepted a payload at roughly twice the cap it claimed to enforce.
test('the byte cap rejects Arabic text whose byte length is over it while its code-unit length fits', async () => {
  const { refCacheFits, REF_CACHE_MAX_BYTES } = await import('../src/utils/refCache.js')
  const over = 'ط'.repeat(1200000)          // 1.2M UTF-16 units, 2.4M UTF-8 bytes
  assert.ok(over.length < REF_CACHE_MAX_BYTES, 'under the cap when counted as code units, which is the old bug')
  assert.ok(Buffer.byteLength(over, 'utf8') > REF_CACHE_MAX_BYTES, 'and over it in bytes')
  assert.equal(refCacheFits(over), false, 'so it is refused')
  assert.equal(refCacheFits('ط'.repeat(1000)), true, 'and ordinary text still fits')
})
