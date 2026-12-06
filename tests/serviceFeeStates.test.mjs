import test from 'node:test'
import assert from 'node:assert/strict'
import { validateOverrideItem } from '../src/utils/appContent.js'
import { feeStateTag } from '../src/utils/fees.js'

// The states a service fee row may carry. `current` is the only one that needs a numeric price and an
// official host; the rest are free text, because the honest answer to "how much" is sometimes a sentence.
const STATES = ['current', 'unconfirmed', 'undated', 'conflict', 'reported', 'not_published']
const LABELS = {
  unconfirmed: 'غير مؤكد',
  undated: 'بدون تاريخ',
  conflict: 'تعارض',
  reported: 'مصدر صحفي',
  not_published: 'الجهة مش ناشرة تعريفة',
}
const item = (state, price = '100') => validateOverrideItem({
  kind: 'variantLogistics', serviceId: 'id-card', variantId: 'first',
  patch: { fees: [{ label: 'رسم', price, state }] },
  sourceUrl: 'https://www.eg.gov.eg/service', sourceDate: '2026-12-06',
})

test('every fee row state the app stores is accepted, and only those', () => {
  for (const state of STATES) assert.ok(item(state), state)
  for (const rejected of ['estimate', 'official', 'source-stated', 'not_priced', 'unknown', '']) {
    assert.equal(item(rejected), null, rejected)
  }
  // current keeps its two conditions: a numeric price and an official host.
  assert.equal(item('current', 'حسب السرعة'), null)
  assert.equal(validateOverrideItem({
    kind: 'variantLogistics', serviceId: 'id-card', variantId: 'first',
    patch: { fees: [{ label: 'رسم', price: '100', state: 'current' }] },
    sourceUrl: 'https://example.test/x', sourceDate: '2026-12-06',
  }), null)
})

test('a state never reaches the screen as its raw key', () => {
  for (const state of STATES) {
    const tag = feeStateTag({ label: 'رسم', price: '100', state })
    assert.ok(!tag.includes(state), `${state} rendered as ${tag}`)
    if (state === 'current') assert.equal(tag, '')
    else assert.equal(tag, LABELS[state], state)
  }
  // The tag steps aside when the row's own text already says it, so a sentence is not doubled.
  assert.equal(feeStateTag({ label: 'رسم', price: 'غير مؤكد', state: 'unconfirmed' }), '')
  assert.equal(feeStateTag({ label: 'رسم', price: '100', state: 'reported' }), 'مصدر صحفي')
})

test('the editor offers every storable state, so none has to be typed by hand', async () => {
  const editor = await import('node:fs').then(fs => fs.readFileSync(new URL('../src/admin/VariantLogisticsEditor.jsx', import.meta.url), 'utf8'))
  for (const state of STATES) assert.ok(editor.includes(`${state}:`), state)
  assert.ok(editor.includes('مصدر صحفي') && editor.includes('الجهة مش ناشرة تعريفة'))
})
