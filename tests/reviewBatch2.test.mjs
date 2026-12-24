// Three defects from the 25 Dec 2026 review: a 404 that returns the wrong shape, a rate-limit counter with no
// precondition, and a publish floor the publisher supplies.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('a missing offices collection answers with the empty state, not with the hashes map alone', async () => {
  // The first page answers 404 when the collection does not exist yet. listHashes returned the bare Map, so the caller
  // read state.hashes as undefined and then called .size on undefined - a 500 where the sync should have seeded from zero.
  const source = read('server/_officesCatalog.js')
  const body = source.slice(source.indexOf('async function listHashes'), source.indexOf('function countQueryBody'))
  assert.doesNotMatch(body, /if \(response\.status === 404\) return out\b/, 'the 404 path returns the whole state')
  assert.match(body, /if \(response\.status === 404\) return \{ hashes: out, pinned, deleted \}/)
})

test('the barcode rate-limit counter is written against the version it read', () => {
  const source = read('server/_suggestionsApi.js')
  const call = source.slice(source.indexOf('const limitWrite = partialUpdateWrite'), source.indexOf('const limitCommit'))
  assert.match(call, /updateTime|exists: false/, 'the counter write carries a precondition')
  assert.match(source, /limitRaw\?\.updateTime/, 'and the version comes from the read')
})

test('the verdict pack floor is a number we hold, not one the publisher states', async () => {
  const { renderPacks, PRODUCT_VERDICT_FLOOR } = await import('../server/_packs.js')
  const row = { gtin: '6221000000001', verdict: 'no', source: 'https://example.test/page', verdictBasis: 'source' }
  // A publisher that sends a short pack and states a floor of 0 used to be accepted, which empties the pack and
  // quietly puts every verdict back to the bundled catalogue on the phone.
  const zeroFloor = renderPacks({ documents: { productVerdicts: { items: [row], floor: 0 } } })
  assert.ok(zeroFloor.dropped.some(d => d.class === 'productVerdicts' && d.reason === 'verdict-rows-below-floor'),
    'a short pack with floor 0 is refused')
  assert.equal(zeroFloor.manifest.packs.productVerdicts, undefined, 'and it is not published')
  // Silence is the same as 0: the floor is ours either way.
  const noFloor = renderPacks({ documents: { productVerdicts: { items: [row] } } })
  assert.ok(noFloor.dropped.some(d => d.class === 'productVerdicts' && d.reason === 'verdict-rows-below-floor'))
  // The publisher may still ask for more than our floor.
  const highFloor = renderPacks({ documents: { productVerdicts: { items: [row], floor: PRODUCT_VERDICT_FLOOR + 10 } } })
  assert.ok(highFloor.dropped.some(d => d.class === 'productVerdicts' && d.reason === 'verdict-rows-below-floor'))
  // The constant cannot sit above the catalogue it is meant to be the floor under.
  const products = JSON.parse(read('public/data/products.json'))
  const withVerdict = products.items.filter(item => item.verdict === 'yes' || item.verdict === 'no').length
  assert.ok(withVerdict >= PRODUCT_VERDICT_FLOOR,
    `the bundled catalogue holds ${withVerdict} verdict rows, the floor says ${PRODUCT_VERDICT_FLOOR}`)
})
