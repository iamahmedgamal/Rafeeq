import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeOptions, shortSpeedLabel, durationFromLabel, durationText, docText, docCondition, docCitation, docCitationUrl, channelBadge } from '../src/utils/serviceTemplate.js'

test('speed labels shorten to the four template names', () => {
  assert.equal(shortSpeedLabel('خدمة عاجل (التسليم يوم العمل التالي)'), 'عاجل')
  // Same-day urgency and «مستعجل» are different products on the sector page, and two chips on one screen must not
  // read the same: مستعجلة is 72 ساعة, عاجلة is نفس اليوم.
  assert.notEqual(shortSpeedLabel('استمارة مستعجلة — الاستلام بعد 72 ساعة'), shortSpeedLabel('استمارة عاجلة — الاستلام في نفس اليوم'))
  assert.equal(shortSpeedLabel('استمارة عاجلة — الاستلام في نفس اليوم'), 'عاجل')
  assert.equal(shortSpeedLabel('خدمة مميزة (التسليم في نفس اليوم)'), 'VIP')
  assert.equal(shortSpeedLabel('خلال 3 أيام'), 'في 3 أيام')
  assert.equal(shortSpeedLabel('عادي'), 'عادي')
})
test('duration is only taken from clear digits and unit', () => {
  assert.equal(durationFromLabel('التسليم خلال 3 أيام'), '3 يوم')
  assert.equal(durationFromLabel('التسليم يوم العمل التالي'), '')
  assert.equal(durationText({ durationMin: 2, durationMax: 4, durationUnit: 'ساعة' }), '2 إلى 4 ساعة')
  assert.equal(durationText({}), '')
})
test('unconfirmed fees stay unknown and estimates are tagged', () => {
  const o = normalizeOptions({}, null, [{ label: 'x', price: 'غير مؤكد', state: 'unconfirmed' }, { label: 'y', price: '47 جنيه', state: 'estimate' }])
  assert.equal(o[0].fee, '')
  assert.equal(o[1].fee, '47 جنيه')
  assert.equal(o[1].feeTag, 'تقدير')
})
test('new options[] data wins over fee rows and unconfirmed fee is hidden', () => {
  const rec = { options: [{ label: 'عادي', feeEgp: 47, feeState: 'official', durationMin: 1, durationMax: 3, durationUnit: 'يوم', channel: 'office' }, { label: 'عاجل', feeEgp: 100, feeState: 'unconfirmed', channel: 'online' }] }
  const o = normalizeOptions(rec, null, [{ label: 'old', price: '1' }])
  assert.equal(o.length, 2)
  assert.equal(o[0].fee, '47 جنيه'); assert.equal(o[0].duration, '1 إلى 3 يوم'); assert.equal(channelBadge(o[0].channel), 'في المكتب')
  assert.equal(o[1].fee, '')
})
test('docs accept strings or {text,condition} with a 20 char tag cap', () => {
  assert.equal(docText({ text: 'شهادة ميلاد', condition: 'للطالب' }), 'شهادة ميلاد')
  assert.equal(docText('ورقة'), 'ورقة')
  assert.equal(docCondition({ text: 'a', condition: 'x'.repeat(30) }).length, 20)
  assert.equal(docCondition('ورقة'), '')
})

import { matchType, overlayVariants, overlayServices } from '../src/utils/serviceTemplate.js'
import { SERVICE_RESEARCH } from '../src/data/serviceResearch.js'
test('research maps only on a mutual unique best name match', () => {
  const types = [{ type: 'تجديد', options: [{ label: 'عادي' }] }, { type: 'بدل فاقد أو تالف', options: [] }]
  const vars = [{ name: 'تجديد بطاقة منتهية' }, { name: 'بطاقة تالفة' }]
  assert.equal(matchType(types, 'تجديد بطاقة منتهية', vars)?.type, 'تجديد')
  assert.equal(matchType(types, 'شيء مختلف تماما', vars), null)
})
test('overlay leaves services without research untouched and applies single types', () => {
  const items = [{ id: 'a' }, { id: 'b' }]
  const r = { b: [{ type: 'x', options: [{ label: 'عادي', feeEgp: 5 }], docs: ['ورقة'], steps: [], where: 'مكتب', channel: 'office', warning: '', sourceNote: '', sources: [] }] }
  const out = overlayServices(items, {}, r)
  assert.deepEqual(out[0], { id: 'a' })
  assert.equal(out[1].where, 'مكتب'); assert.equal(out[1].steps, undefined)
})
test('research data: every docs row is within 60 chars, steps within 2 x 80, passport uses official fees', () => {
  for (const types of Object.values(SERVICE_RESEARCH)) for (const t of types) {
    assert.ok(t.docs.every(d => d.length <= 60)); assert.ok(t.steps.length <= 2 && t.steps.every(s => s.length <= 80)); assert.ok(t.warning.length <= 80)
  }
  const fees = SERVICE_RESEARCH.passport.flatMap(t => t.options.map(o => o.feeEgp))
  assert.ok(fees.includes(705) && fees.includes(1155) && !fees.includes(1110))
  assert.ok(SERVICE_RESEARCH['passport-renew'][0].options.some(o => o.feeEgp === 705))
  assert.ok(SERVICE_RESEARCH['vehicle-data-certificate'][0].options.some(o => o.feeEgp === 260))
})

test('duration: the hedge is a badge, never part of the value, and a row with no duration says so', () => {
  for (const types of Object.values(SERVICE_RESEARCH)) for (const t of types) for (const o of t.options || []) {
    assert.ok(!/تقدير|غير مؤكد/.test(String(o.duration || '')), `${o.label} carries the word in the value: ${o.duration}`)
    assert.ok(!(o.duration && o.durationNote), `${o.label} carries a duration and a note at once`)
    if (o.durationNote) assert.ok(String(o.durationNote).length > 10, `${o.label} note says nothing`)
    if (o.durationNote) assert.ok(!/غير مؤكد|تقديري/.test(o.durationNote), o.durationNote)
  }
  const est = normalizeOptions({ options: [{ label: 'x', duration: '3 يوم', durationState: 'estimate' }] }, null, [])[0]
  assert.equal(est.duration, '3 يوم')
  assert.equal(est.durationTag, 'تقدير')
  const bare = normalizeOptions({ options: [{ label: 'z', duration: '', durationState: 'estimate' }] }, null, [])[0]
  assert.equal(bare.durationTag, '')
  const none = normalizeOptions({ options: [{ label: 'y', duration: '', durationNote: 'مفيش مدة منشورة' }] }, null, [])[0]
  assert.equal(none.duration, '')
  assert.equal(none.durationTag, '')
  assert.equal(none.durationNote, 'مفيش مدة منشورة')
})

test('hand mappings: criminal-record gets speed options on every purpose variant, driving renewal and lost map to private-licence types', async () => {
  const { overlayVariants } = await import('../src/utils/serviceTemplate.js')
  const { SERVICE_RESEARCH } = await import('../src/data/serviceResearch.js')
  const V = { 'criminal-record': [{ name: 'للعمل داخل مصر: التقديم في وحدة إصدار', docs: ['x'] }, { name: 'للسفر أو الهجرة: تحقق من متطلبات الجهة', docs: ['y'] }], driving: [{ name: 'تجديد رخصة' }, { name: 'بدل تالف' }] }
  const o = overlayVariants(V, SERVICE_RESEARCH)
  for (const v of o['criminal-record']) assert.ok(v.options.length >= 2)
  assert.deepEqual(o['criminal-record'][0].docs, ['x'])
  assert.ok(o.driving[0].options.every(x => x.feeEgp === null && x.feeState === 'not_published'))
  assert.ok(o.driving[1].options.every(x => x.feeEgp === null && x.feeState === 'not_published'))
})

test('a paper citation comes from its own field and never from cutting the text', () => {
  assert.equal(docCitation('استمارة طلب بطاقة من مكتب السجل المدني، تُشترى وتُملأ. (دليل خدمات الدقهلية)'), '')
  assert.equal(docCitation({ text: 'استمارة طلب بطاقة من مكتب السجل المدني', citation: 'دليل خدمات الدقهلية' }), 'دليل خدمات الدقهلية')
  assert.equal(docCitation({ text: 'نص', cite: 'مصدر' }), 'مصدر')
  assert.equal(docText({ text: 'استمارة طلب', citation: 'دليل' }), 'استمارة طلب')
  assert.equal(docText('نص|شرط'), 'نص')
})

test('a paper citation can carry the page it came from', () => {
  const d = { text: 'بطاقة رقم قومي سارية', citation: 'الداخلية: مستندات الجواز', citationUrl: 'https://moi.gov.eg/Passports/home/PassportRequiredPapers' }
  assert.equal(docCitation(d), 'الداخلية: مستندات الجواز')
  assert.equal(docCitationUrl(d), 'https://moi.gov.eg/Passports/home/PassportRequiredPapers')
  assert.equal(docCitationUrl('نص عادي'), '')
  assert.equal(docCitationUrl({ text: 'نص' }), '')
})
