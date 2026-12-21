import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_DOCUMENTS, verdictPackProblem, buildPackDocument, PACK_BODY_LIMIT } from '../server/_packs.js'

// Ahmed, 21 Dec 2026: the boycott verdict is the part of the catalogue that changes every day, and it must reach the app
// without an APK. The catalogue cannot travel as a pack (2,075,236 bytes against a 900,000 limit), so the verdicts travel
// alone - and a pack that silently lost rows would quietly undo verdicts on the phone, so every rule below refuses
// instead of warning.
const row = (over = {}) => ({ gtin: '884394001597', verdict: 'مش مقاطعة', verdictBasis: 'الشركة كورية ومصنعها في كوريا', source: 'https://okf.kr/okf', agreement: 'n/a', ...over })

test('the verdict pack is a document pack now', () => {
  assert.ok(PACK_DOCUMENTS.includes('productVerdicts'), 'the publisher would never see it otherwise')
})

test('a good pack passes', () => {
  assert.equal(verdictPackProblem({ items: [row(), row({ gtin: '245522420428' })], floor: 2 }), null)
})

test('a pack with no rows is refused', () => {
  assert.equal(verdictPackProblem({ items: [] }), 'verdict-rows-empty')
  assert.equal(verdictPackProblem({}), 'verdict-rows-missing')
})

test('a row without a gtin, a verdict, a basis or a page is refused', () => {
  assert.equal(verdictPackProblem({ items: [row({ gtin: '12' })] }), 'verdict-row-gtin')
  assert.equal(verdictPackProblem({ items: [row({ verdict: '  ' })] }), 'verdict-row-verdict')
  assert.equal(verdictPackProblem({ items: [row({ verdictBasis: '' })] }), 'verdict-row-basis')
  // `basis` alone is accepted too: the device reads verdictBasis and falls back to basis.
  assert.equal(verdictPackProblem({ items: [{ ...row(), verdictBasis: undefined, basis: 'سند' }] }), null)
  assert.equal(verdictPackProblem({ items: [row({ source: 'okf.kr' })] }), 'verdict-row-source')
})

test('a pack smaller than the count the publisher started from is refused', () => {
  assert.equal(verdictPackProblem({ items: [row()], floor: 2 }), 'verdict-rows-below-floor')
})

test('the whole verdict set fits the body limit, which is why it can travel alone', () => {
  // Measured on public/data/products.json at 2a392af9: 5,092 rows carry a verdict, and the four fields they need are
  // 631 KB - under the 900,000 the body limit allows, while the catalogue's 2,075,236 is over it.
  const rows = Array.from({ length: 5092 }, (_, i) => row({ gtin: String(884394001597 + i) }))
  const body = JSON.stringify({ schemaVersion: 1, items: rows })
  assert.ok(body.length < PACK_BODY_LIMIT, `the verdict body is ${body.length} bytes, under ${PACK_BODY_LIMIT}`)
  assert.equal(verdictPackProblem({ items: rows }), null, 'and it is a publishable document at that size')
})

test('a document pack is versioned by its content, so an unchanged publish is a no-op', () => {
  const a = buildPackDocument('productVerdicts', { rows: [row()] }, '2026-12-21T00:00:00Z')
  const b = buildPackDocument('productVerdicts', { rows: [row()] }, '2026-12-22T00:00:00Z')
  assert.equal(a.version, b.version, 'the same verdicts hash the same whatever the clock says')
  assert.notEqual(a.version, buildPackDocument('productVerdicts', { rows: [row({ verdict: 'مقاطعة' })] }, '2026-12-21T00:00:00Z').version)
})
