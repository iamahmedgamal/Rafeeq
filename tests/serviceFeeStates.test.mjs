import test from 'node:test'
import assert from 'node:assert/strict'
import { validateOverrideItem } from '../src/utils/appContent.js'
import { feeStateTag, parseFeeRange, formatFeeRange } from '../src/utils/fees.js'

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
  // current keeps its two conditions: a digits-only price and an official host.
  assert.equal(item('current', 'حسب السرعة'), null)
  assert.equal(item('current', 'حسب الحالة'), null)
  assert.equal(item('current', 'تقدير 300–500'), null)
  assert.equal(validateOverrideItem({
    kind: 'variantLogistics', serviceId: 'id-card', variantId: 'first',
    patch: { fees: [{ label: 'رسم', price: '100', state: 'current' }] },
    sourceUrl: 'https://example.test/x', sourceDate: '2026-12-06',
  }), null)
})

test('a stated zero is current only as the authority words it, and only on its own host', () => {
  // «بدون رسوم» is the authority's own claim, so it earns the untagged state on a government page.
  assert.ok(item('current', 'بدون رسوم'))
  // The same words on a non-government host are not a claim by the authority.
  assert.equal(validateOverrideItem({
    kind: 'variantLogistics', serviceId: 'tax-card', variantId: 'first',
    patch: { fees: [{ label: 'فتح الملف', price: 'بدون رسوم', state: 'current' }] },
    sourceUrl: 'https://example.test/x', sourceDate: '2026-12-06',
  }), null)
  // A digits price on a non-government host is still rejected: that rule did not soften.
  assert.equal(validateOverrideItem({
    kind: 'variantLogistics', serviceId: 'tax-card', variantId: 'first',
    patch: { fees: [{ label: 'رسم', price: '100', state: 'current' }] },
    sourceUrl: 'https://example.test/x', sourceDate: '2026-12-06',
  }), null)
  // And the words carry through the arithmetic as a zero, not as an unreadable string.
  assert.deepEqual(parseFeeRange('بدون رسوم'), { min: 0, max: 0 })
  assert.equal(formatFeeRange(parseFeeRange('بدون رسوم')), 'مجاناً')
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

// The kind of date a row holds is not decoration: «منشور على صفحة بتاريخ تحديث» and «ساري من» are different
// claims, and the badge has to say which one before the reader decides to trust the number.
test('an effective date is its own kind, with its own badge, and the row still speaks for itself', async () => {
  const { feeStateOf, feeSourceHref } = await import('../src/utils/feeState.js')
  const row = (extra) => ({ label: 'رسم', price: '68', state: 'current', source: 'https://egyptera.org/en/TarrifApril2026.aspx', ...extra })
  // A tariff in force from a day is badged as such, and keeps the sentence the row wrote for itself.
  assert.deepEqual(feeStateOf(row({ sourceDate: '2026-04-01', sourceDateKind: 'effective', verdictText: 'التعريفة سارية من أبريل 2026.' })),
    { badge: 'سارية من', line: 'التعريفة سارية من أبريل 2026.' })
  // With no sentence of its own the row prints the effective-date line, not the update-stamp one.
  const own = feeStateOf(row({ sourceDate: '2026-04-01', sourceDateKind: 'effective' }))
  assert.equal(own.badge, 'سارية من')
  assert.match(own.line, /ساري من 1\/4\/2026/)
  assert.ok(!/تاريخ تحديث 1\/4\/2026/.test(own.line))
  // The other two kinds keep the published-price badge: the badge names the kind only where it differs.
  assert.equal(feeStateOf(row({ sourceDate: '2026-12-01', sourceDateKind: 'update' })).badge, 'سعر منشور')
  assert.equal(feeStateOf(row({ sourceDate: '2026-12-01' })).badge, 'سعر منشور')
  // An effective date with no date to print claims nothing.
  assert.equal(feeStateOf(row({ sourceDate: '2026-13-40', sourceDateKind: 'effective' })).badge, 'سعر منشور')
  // A row whose figures come from a calculator the page does not print offers no link to it.
  assert.equal(feeSourceHref({ label: 'رسم', price: '1.40', state: 'undated', source: '' }), null)
})
