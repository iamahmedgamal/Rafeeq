import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('no per-item source block is printed beside a bus or intercity route', () => {
  assert.equal(src.includes('CatalogEvidence'), false, 'the per-item evidence block and its import are gone')
  assert.equal(src.includes('record={{source:b.source,verifiedAt:b.sourceDocumentDate}}'), false)
})

test('the one source line still names the operator sites, without promising a source per route', () => {
  assert.match(src, /data-testid="transit-source-line"/)
  assert.match(src, /intercity:'مواقع شركات الأتوبيس نفسها \(سوبر جيت، جو باص وغيرهم\)'/)
  assert.equal(src.includes('والمصدر مكتوب مع كل خط'), false, 'the line no longer promises a source beside every route')
  assert.equal(src.includes('المكتوبة مع كل خط'), false)
})
