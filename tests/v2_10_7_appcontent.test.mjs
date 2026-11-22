import test from 'node:test'
import assert from 'node:assert/strict'
const { validateOverrideItem, validateContentDocument, applyItemOverrides, normalizeAppContent } = await import('../src/utils/appContent.js')

const good = { kind: 'variants', serviceId: 'work-stub', variantId: 'new', patch: { docs: ['بطاقة رقم قومي سارية'] }, sourceUrl: 'https://digital.gov.eg/x', sourceDate: '2026-11-22' }

test('valid override passes and is normalised', () => {
  const r = validateOverrideItem(good)
  assert.equal(r.serviceId, 'work-stub')
  assert.deepEqual(r.patch.docs, ['بطاقة رقم قومي سارية'])
})
test('rejects missing source, http source, bad date, unknown kind, unknown field, html', () => {
  for (const bad of [
    { ...good, sourceUrl: '' }, { ...good, sourceUrl: 'http://x.eg/a' }, { ...good, sourceDate: '22/11/2026' },
    { ...good, kind: 'rules' }, { ...good, patch: { price: ['1'] } }, { ...good, patch: { docs: ['<script>x</script>'] } },
    { ...good, serviceId: '../x' }, { ...good, patch: {} }
  ]) assert.equal(validateOverrideItem(bad), null)
})
test('document: wrong schema yields no items; bad rows are counted, good ones kept', () => {
  assert.deepEqual(validateContentDocument({ schemaVersion: 2, items: [good] }).items, [])
  const r = validateContentDocument({ schemaVersion: 1, items: [good, { ...good, sourceDate: 'x' }] })
  assert.equal(r.items.length, 1); assert.equal(r.rejected, 1)
})
test('apply never mutates base and records the source', () => {
  const base = [{ __key: 'work-stub/new', docs: ['a'], name: 'n' }]
  const { items } = validateContentDocument({ schemaVersion: 1, items: [good] })
  const out = applyItemOverrides(base, items, 'variants', i => `${i.serviceId}/${i.variantId}`)
  assert.deepEqual(base[0].docs, ['a'])
  assert.deepEqual(out[0].docs, ['بطاقة رقم قومي سارية'])
  assert.equal(out[0].contentSource.date, '2026-11-22')
})

test('corrupt content kind cannot read inherited object properties or crash normalization', () => {
 for (const kind of ['__proto__','constructor','toString']) {
  assert.doesNotThrow(()=>normalizeAppContent({schemaVersion:1,items:[{kind}]}))
  assert.deepEqual(normalizeAppContent({schemaVersion:1,items:[{kind}]}).items,[])
 }
})
test('source date rejects calendar overflow instead of silently accepting a later day', () => {
 const make = sourceDate => ({kind:'embassyNote',cityId:'test',patch:{note:'Test note'},sourceUrl:'https://example.test/source',sourceDate})
 assert.equal(validateOverrideItem(make('2026-02-31')),null)
 assert.equal(validateOverrideItem(make('2026-04-31')),null)
 assert.equal(validateOverrideItem(make('2025-02-29')),null)
 assert.equal(validateOverrideItem(make('2024-02-29'))?.sourceDate,'2024-02-29')
})
