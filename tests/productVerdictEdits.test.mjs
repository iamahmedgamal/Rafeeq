import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { verdictItemsOf, buildVerdictPack, editOne, editBrand, verdictAudit, verdictRowProblem, VERDICT_STATES } from '../src/admin/productVerdictEdits.js'

// Ahmed, 21 Dec 2026: the verdict must be editable from the dashboard and reach the app without a build. Everything the
// screen needs is pure so the rules can be tested against the real catalogue, not against a fixture that agrees with them.
const catalogue = JSON.parse(fs.readFileSync(new URL('../public/data/products.json', import.meta.url), 'utf8')).items
const items = verdictItemsOf(catalogue)

test('the catalogue speaks two verdict values, and the editor knows exactly those', () => {
  const seen = new Set(catalogue.filter(r => r.verdict).map(r => r.verdict))
  assert.deepEqual([...seen].sort(), ['no', 'yes'], 'measured on the shipped catalogue')
  assert.deepEqual([...VERDICT_STATES].sort(), ['no', 'yes'], 'a third value would need the app to learn it first')
})

test('the pack stays under the body limit the server enforces', () => {
  const { document } = buildVerdictPack(items, items.length)
  const bytes = Buffer.byteLength(JSON.stringify(document))
  assert.ok(bytes < 900000, `the document is ${bytes} bytes; the server refuses anything over 900,000`)
  assert.ok(document.items.length > 5000, 'and it still carries the verdicts, not a sample of them')
})

test('a row whose gtin cannot be applied is left out and named, never dropped in silence', () => {
  const { document, skipped } = buildVerdictPack(items, items.length)
  assert.equal(document.count + skipped.length, items.length, 'every row is accounted for')
  assert.ok(skipped.every(s => s.problem === 'gtin'), 'and the reason is named')
  // 18 rows carry a code shorter than the eight digits the device accepts (4966784, 653077, …); the point is that the
  // guard names them, not that every code is the same length.
  assert.ok(skipped.every(s => !/^[0-9]{8,14}$/.test(String(s.gtin))), 'the rows left out are the ones the device could not apply')
})

test('editing one product changes that product and nothing else', () => {
  const gtin = items[0].gtin
  const { items: next, changed, problem } = editOne(items, gtin, { verdict: 'yes', source: 'https://example.com/p', verdictBasis: 'صفحة الشركة' }, { who: 'staff@rafeeq', when: '2026-12-21T10:00:00Z' })
  assert.equal(problem, null)
  assert.equal(changed.verdict, 'yes')
  assert.equal(changed.updatedBy, 'staff@rafeeq')
  assert.equal(next.length, items.length, 'no row was added or lost')
  assert.equal(next.filter(r => r.updatedAt).length, 1, 'exactly one row carries the stamp')
})

test('an edit that would produce an unappliable row is refused', () => {
  const { changed, problem } = editOne(items, items[0].gtin, { verdict: 'مقاطعة' })
  assert.equal(changed, null)
  assert.equal(problem, 'verdict')
})

test('a brand edit hits every row of that brand, and a brand that is not there says so', () => {
  const brand = items[0].brand
  const hits = items.filter(r => r.brand === brand).length
  const bulk = editBrand(items, brand, { verdict: 'no' }, { who: 'staff@rafeeq', when: '2026-12-21T10:00:00Z' })
  assert.equal(bulk.problem, null)
  assert.equal(bulk.changed.length, hits, 'every row of the brand, no more')
  assert.equal(editBrand(items, 'brand-that-does-not-exist', { verdict: 'no' }).problem, 'brand-not-in-catalogue')
})

test('every edit leaves an audit row that says who, what and before/after', () => {
  const row = verdictAudit({ gtin: items[0].gtin, brand: items[0].brand, before: items[0], after: { ...items[0], verdict: 'no' }, who: 'staff@rafeeq', when: '2026-12-21T10:00:00Z' })
  assert.equal(row.action, 'product_verdict')
  assert.equal(row.by, 'staff@rafeeq')
  assert.equal(row.ts, '2026-12-21T10:00:00Z')
  assert.ok(row.before && row.after, 'before and after both recorded')
  assert.equal(verdictAudit({ kind: 'brand', brand: 'x' }).action, 'product_verdict_brand')
})

test('the guard refuses a source that is not a page', () => {
  assert.equal(verdictRowProblem({ gtin: '884394001597', verdict: 'no', source: 'okf.kr', verdictBasis: 'x' }), 'source')
  assert.equal(verdictRowProblem({ gtin: '884394001597', verdict: 'no', source: 'https://okf.kr/okf', verdictBasis: 'x' }), null)
})
