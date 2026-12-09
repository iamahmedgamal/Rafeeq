// Every other manual-edit editor records a source as sourceUrl and renders it as a link (family guide, transit hubs,
// buses, intercity). The services editor wrote free text only, so nothing downstream could open the source and
// reopening the editor read the field back empty. This pins the shared shape.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { serviceDraft, serviceForm } from '../src/admin/serviceEditor.js'

const form = { name: 'تجديد جواز السفر', online: 'أونلاين', docs: 'صورة البطاقة', steps: 'ادفع الرسوم', fees: 'تجديد:500', link: '', note: '', source: 'https://www.gov.eg/passport' }

test('a real link is recorded as sourceUrl, in the shape the other editors use', () => {
  const draft = serviceDraft(form, null)
  assert.equal(draft.patch.contentEdit.sourceUrl, 'https://www.gov.eg/passport')
  assert.equal(draft.patch.contentEdit.verification, 'unconfirmed')
})

test('a source that is not a link never becomes a link', () => {
  // A note-only edit keeps its prose: a dead link built from prose is worse than no link.
  for (const source of ['من الموقع', 'http://www.gov.eg/passport', 'www.gov.eg']) {
    const draft = serviceDraft({ ...form, source, fees: '' }, null)
    assert.equal(draft.patch.contentEdit.sourceUrl, undefined, `source: ${source}`)
    assert.equal(draft.patch.contentEdit.source, source)
  }
})

test('changing a fee or an option price is refused without an openable link, and the refusal names the link', () => {
  for (const source of ['من الموقع', 'http://www.gov.eg/passport', 'www.gov.eg']) {
    assert.throws(() => serviceDraft({ ...form, source }, null), /تعديل سعر أو رسم محتاج رابط HTTPS للمصدر/, `source: ${source}`)
  }
  // An empty source is refused one step earlier, by the guard that already asked for a name and a source.
  assert.throws(() => serviceDraft({ ...form, source: '' }, null), /اكتب اسم الخدمة ومصدرها/)
  try {
    serviceDraft({ ...form, source: 'من الموقع' }, null)
    assert.fail('should have thrown')
  } catch (error) {
    assert.match(error.message, /حطه في قائمة المصادر أو في خانة المصدر/)
    assert.match(error.message, /أو سيب السعر زي ما هو/)
  }
})

test('a note-only edit is not blocked by the fee rule', () => {
  const draft = serviceDraft({ ...form, source: 'ملاحظة من الموظف', fees: '' }, null)
  assert.ok(draft)
  assert.equal(draft.patch.contentEdit.sourceUrl, undefined)
})

test('reopening a sourceUrl record shows its link instead of an empty field', () => {
  const row = { name: 'خدمة', fees: [{ label: 'رسم', price: '10' }], contentEdit: { sourceUrl: 'https://www.gov.eg/x', sourceDate: '2026-11-01', verification: 'unconfirmed' } }
  assert.equal(serviceForm(row).source, 'https://www.gov.eg/x')
})

test('reopening and saving that record unchanged invents no change', () => {
  const row = { name: 'خدمة', online: '', docs: [], steps: [], fees: [{ label: 'رسم', price: '10' }], link: '', note: '', contentEdit: { sourceUrl: 'https://www.gov.eg/x', sourceDate: '2026-11-01', verification: 'unconfirmed' } }
  assert.equal(serviceDraft(serviceForm(row), row), null)
})

test('a legacy free-text source still reopens and round trips', () => {
  const row = { name: 'خدمة قديمة', fees: [{ label: 'رسم', price: '10' }], source: 'ملاحظة قديمة', contentEdit: { source: 'ملاحظة قديمة', verification: 'unconfirmed' } }
  assert.equal(serviceForm(row).source, 'ملاحظة قديمة')
  assert.equal(serviceDraft(serviceForm(row), row), null)
})

test('an option price is money too: changing it is refused without a link', () => {
  const base = { ...form, fees: '', source: 'من الموقع' }
  assert.throws(() => serviceDraft({ ...base, options: 'نوع خدمة|500|3 أيام|أونلاين' }, null), /تعديل سعر أو رسم محتاج رابط HTTPS للمصدر/)
  const ok = serviceDraft({ ...base, source: 'https://www.gov.eg/options', options: 'نوع خدمة|500|3 أيام|أونلاين' }, null)
  assert.equal(ok.patch.options[0].feeEgp, 500)
  assert.equal(ok.patch.contentEdit.sourceUrl, 'https://www.gov.eg/options')
})

test('the sources page opens the manual edit\'s source instead of printing a link as text', () => {
  // 09/12/2026: the service screen stopped printing the input source under the field; the sources page owns it now.
  // A link is rendered as a link; a note that is not a link stays text, so no dead href is ever built from prose.
  const screen = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const line = screen.split('\n').find(l => l.includes('service-manual-source')) || ''
  assert.doesNotMatch(line, /href=\{cur\.contentEdit\.sourceUrl\}/, 'the service screen prints the input source again')
  const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
  assert.match(page, /row\.manual\.url \? <a href=\{row\.manual\.url\}/)
  assert.match(page, /: row\.manual\.note\}/)
})

test('a link in the service source list counts for a fee change, and the list is preferred', () => {
  const draft = serviceDraft({ ...form, source: 'ملاحظة من الموظف', sources: 'بوابة رسمية|https://www.gov.eg/fees' }, null)
  assert.equal(draft.patch.fees[0].price, '500')
  assert.equal(draft.patch.contentEdit.sourceUrl, 'https://www.gov.eg/fees')
  assert.equal(draft.patch.contentEdit.source, 'ملاحظة من الموظف')
})

test('a source list line that is not a link is still refused on its own', () => {
  assert.throws(() => serviceDraft({ ...form, sources: 'بوابة|www.gov.eg' }, null), /كل مصدر لازم رابط HTTPS صحيح/)
})
