// 29 Dec 2026: the verdict pack had a class, a floor, a validator - and no content, because the only writer was the
// admin screen and nobody had ever saved an edit there. The build fills that empty case from the catalogue in the
// repository, with the screen's own builder, and it fills it only when the document does not exist.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { verdictSeedFromCatalogue } from '../src/admin/productVerdictEdits.js'
import { PRODUCT_VERDICT_FLOOR, verdictPackRows, verdictPackProblem } from '../server/_packs.js'

const rows = JSON.parse(readFileSync(new URL('../public/data/products.json', import.meta.url), 'utf8'))
const list = Array.isArray(rows) ? rows : (rows.items || rows.products || [])

test('the seed carries every verdict the device can apply, and names the ones it cannot', () => {
  const { document, skipped, withoutVerdict } = verdictSeedFromCatalogue(list)
  const withVerdict = list.filter(row => row && typeof row.verdict === 'string' && row.verdict.trim())
  assert.equal(withVerdict.length + withoutVerdict, list.length, 'every product is either published or counted as having no verdict')
  assert.equal(document.count + skipped.length, withVerdict.length, 'every verdict is either carried or skipped with a reason')
  assert.ok(skipped.length > 0, 'the catalogue carries rows with a code the device contract refuses')
  for (const row of skipped) assert.ok(row.problem, 'a skipped row is named with its problem')
  // The catalogue's own numbers, measured rather than typed: 5,192 verdicts, 18 with a seven-digit code.
  assert.equal(withVerdict.length, 5192)
  assert.equal(skipped.length, 18)
  assert.equal(document.count, 5174)
})

test('the seed passes the publisher own gates, which the old floor did not allow', () => {
  const { document } = verdictSeedFromCatalogue(list)
  assert.equal(verdictPackProblem(document), null, 'the document is one the publisher accepts')
  assert.ok(verdictPackRows(document).length >= PRODUCT_VERDICT_FLOOR, 'and it is not below the floor')
  assert.equal(PRODUCT_VERDICT_FLOOR, 5174, 'the floor is the number the device can apply, not the number the file holds')
})

test('the document fits the limits it has to travel under', () => {
  // 29 Dec 2026: whole rows made a 1,763,610-byte document and Firestore refused the write (1 MiB limit). The fields a
  // reader applies are five, and the device already carries the catalogue these rows are merged over.
  const { document } = verdictSeedFromCatalogue(list)
  const bytes = JSON.stringify(document).length
  assert.ok(bytes < 900000, `the pack body limit is 900,000 bytes, the document is ${bytes}`)
  assert.deepEqual(Object.keys(document.items[0]).sort(), ['gtin', 'source', 'verdict', 'verdictBasis'])
})

test('a product with no verdict is never given one', () => {
  const { document } = verdictSeedFromCatalogue([{ gtin: '12345678', verdict: 'no', verdictBasis: 'source', source: 'https://x.test' }, { gtin: '87654321', name: 'بلا حكم' }])
  assert.equal(document.count, 1)
  assert.deepEqual(document.items.map(row => row.gtin), ['12345678'])
})
