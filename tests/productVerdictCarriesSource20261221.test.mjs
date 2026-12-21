import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// 21 December 2026: the catalogue shipped 78 verdicts with `verdictBasis` and `source` on none of them - the generator
// only attached a page to the listed rows. A «مش مقاطعة» with nothing behind it is the same defect as a «مقاطعة» with
// nothing behind it: the owner's rule is a verdict that comes from a source, in both directions.
const products = JSON.parse(fs.readFileSync(new URL('../public/data/products.json', import.meta.url), 'utf8')).items

test('every verdict in the catalogue carries its basis and its page', () => {
  const withVerdict = products.filter(item => item.verdict)
  const naked = withVerdict.filter(item => !item.verdictBasis || !/^https:\/\//.test(String(item.source || '')))
  assert.deepEqual(naked.map(item => item.gtin), [], 'verdicts with no source: ' + naked.map(item => item.gtin).join(', '))
  assert.ok(withVerdict.length > 100, `the catalogue carries ${withVerdict.length} verdicts`)
})

test('a verdict is only ever listed or reviewed, never a clearance with no page', () => {
  const wrong = products.filter(item => item.verdict && !['listed', 'reviewed'].includes(item.classification))
  assert.deepEqual(wrong.map(item => item.gtin), [])
})
