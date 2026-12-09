// Main, 10 Dec (item 19): «لو الرسوم مش موجودة اكتب «الرسم بيتحدد من مصلحة الجوازات» بدل تعريفة الكبار.»
// The passport page publishes a tariff for the service, and the under-15 case has no fee row of its own, so the
// adult figure was printed under the child's case as if it were the child's. The case names who sets the fee.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const variants = fs.readFileSync(new URL('../src/data/variants.js', import.meta.url), 'utf8')

const passportBlock = (() => {
  const start = variants.indexOf("'passport':")
  const end = variants.indexOf("'passport-renew':")
  assert.ok(start > 0 && end > start, 'the passport service is still in the variants data')
  return variants.slice(start, end)
})()

test('the under-15 passport case says who sets the fee, not the adult tariff', () => {
  const child = passportBlock.slice(passportBlock.indexOf('"id": "child"'))
  assert.match(child, /"feeUnpublished": true/, 'the case carries no fee of its own and says so')
  assert.match(child, /"feeNote": "الرسم بيتحدد من مصلحة الجوازات"/, 'in the words main asked for')
})

test('every other passport case keeps the published tariff', () => {
  const others = passportBlock.replace(/"id": "child"[\s\S]*?(?=\n \{)/, '')
  assert.ok(!/feeUnpublished/.test(others), 'only the case with no published fee opts out')
})

test('the screen answers the case before it prints any price at all', () => {
  const gate = app.indexOf('if(v?.feeUnpublished)return')
  const priced = app.indexOf('if(opts.length>=2&&known.length)')
  const single = app.indexOf('if(opts.length===1&&known.length)')
  const tariff = app.indexOf('if(tariff.length)return')
  assert.ok(gate > 0, 'the fee-unpublished answer exists')
  // The first cut of this fix sat next to the tariff block, and the adult options (705 / 805 / 1205) are returned
  // above it, so the child case still printed the adult numbers. The answer has to come before every priced return.
  assert.ok(priced > 0 && gate < priced, 'it is answered before the priced-options return')
  assert.ok(single > 0 && gate < single, 'and before the single-option return')
  assert.ok(tariff > 0 && gate < tariff, 'and before the tariff block')
  assert.match(app, /data-testid="service-fee-unpublished"/, 'the sentence has its own hook')
  assert.match(app, /v\.feeNote\|\|/, 'it prints the case sentence rather than a number of its own')
})
