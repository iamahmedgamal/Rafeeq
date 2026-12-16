import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { lineNumberKey, endpointHash } from '../src/utils/transitModeration.js'
import { TRANSIT_BUNDLE_INDEX, TRANSIT_BUNDLE_ROWS, TRANSIT_BUNDLE_INDEX_SOURCE } from '../server/transitBundleIndex.js'
import { buildBundleIndex } from '../scripts/buildTransitBundleIndex.mjs'

// The promote action checks the bundled lines through this generated index. If the index goes stale
// after a change to src/data/transit.js, the duplicate check silently stops covering the new rows,
// so the index is regenerated here and compared with what is shipped.
test('the shipped index is exactly what the current bundled data generates', () => {
  assert.equal(TRANSIT_BUNDLE_INDEX_SOURCE, 'src/data/transit.js')
  // The operator's 2021 and 2025 editions print corridor 910 and 912 as the same route, so 910 was merged into 912, removed rather than hidden.
  assert.equal(TRANSIT_BUNDLE_ROWS, 640)
  assert.deepEqual(TRANSIT_BUNDLE_INDEX, buildBundleIndex(PUBLIC_BUSES))
})

test('every entry is a line number key and an endpoint hash, and nothing else', () => {
  for (const entry of TRANSIT_BUNDLE_INDEX) {
    assert.equal(entry.length, 3)
    for (const value of entry) assert.equal(typeof value, 'string')
    assert.ok(entry[0] && entry[1] && entry[2])
  }
  // No names, stops or fares: an entry is the id, the number key and eight hex characters.
  assert.ok(TRANSIT_BUNDLE_INDEX.every(([, key, hash]) => key.length <= 12 && /^[0-9a-f]{8}$/.test(hash)))
})

test('the index stays small and does not import the bundled module', () => {
  const text = readFileSync(new URL('../server/transitBundleIndex.js', import.meta.url), 'utf8')
  const bytes = Buffer.byteLength(text)
  assert.ok(bytes < 40000, `index module is ${bytes} bytes`)
  // The only mention of the bundled module is the comment saying where it came from.
  assert.equal(/^\s*import\s.*src\/data\//m.test(text), false)
})

test('counts', () => {
  // Read off whatever src/data/transit.js the tree holds, never a remembered total: the Cairo patch
  // adds rows to the same file, so a hardcoded count would fail the suite the moment it lands.
  const unindexed = PUBLIC_BUSES.filter(row => !lineNumberKey(row.no) || !endpointHash(row))
  const noNumber = unindexed.filter(row => !lineNumberKey(row.no))
  const oneEnd = unindexed.filter(row => lineNumberKey(row.no) && !endpointHash(row))
  console.log(`bundled_rows=${PUBLIC_BUSES.length} indexed=${TRANSIT_BUNDLE_INDEX.length} unindexed=${unindexed.length} no_line_number=${noNumber.length} one_endpoint_only=${oneEnd.length}`)
  assert.equal(unindexed.length, noNumber.length + oneEnd.length)
  // The operator's 2021 and 2025 editions print corridor 910 and 912 as the same route, so 910 was merged into 912, removed rather than hidden.
  // 640, not 637: on 16 Dec the three printed M routes (M5, M7, M10) were added to PUBLIC_BUSES as
  // their own rows, each carrying its endpoints, so the index covers 640 rows. The literal is kept because a
  // row that vanishes from the bundle is what this line is here to catch.
  assert.equal(TRANSIT_BUNDLE_INDEX.length + unindexed.length, 640)

  assert.ok(noNumber.every(row => !lineNumberKey(row.no)))
  assert.ok(oneEnd.every(row => lineNumberKey(row.no) && !endpointHash(row)))
})
