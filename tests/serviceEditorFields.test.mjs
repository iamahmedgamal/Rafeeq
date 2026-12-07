import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EMPTY_SERVICE_FORM, serviceForm, serviceDraft, optionLines, sourceLines, optionsText, sourcesText, channelCode, validServiceEditorRow } from '../src/admin/serviceEditor.js'

// A row shaped like the researched ones the seed writes: catalogue content plus the fields the editor could not reach.
const researched = () => ({
  name: 'جواز سفر',
  source: 'https://example.gov/passport',
  docs: ['الرقم القومي', 'صورة شخصية'],
  steps: ['املأ الطلب', 'ادفع الرسوم'],
  fees: [{ label: 'الرسم', price: '705', state: 'current' }],
  checkedFields: ['docs', 'steps'],
  unresolvedFields: [],
  where: 'مصلحة الجوازات، العباسية',
  channel: 'both',
  channelNote: 'الدفع كاش في المكتب',
  office: 'مصلحة الجوازات',
  duration: '3 إلى 7 أيام',
  warning: 'المواعيد بتتغير',
  sourceNote: 'آخر تحديث من الموقع الرسمي',
  nameEn: 'Passport',
  options: [{ label: 'عادي', feeEgp: 705, duration: '3 إلى 7 أيام', channel: 'office', feeState: 'current', feeSourceUrl: 'https://example.gov/fees' }],
  sources: [{ label: 'الموقع الرسمي', url: 'https://example.gov/passport' }]
})

test('a researched row round-trips through the form without producing a patch', () => {
  const row = researched()
  assert.equal(serviceDraft(serviceForm(row), row), null)
})

test('every editor field survives form -> draft -> form', () => {
  const row = researched()
  const form = serviceForm(row)
  const { patch } = serviceDraft({ ...form, where: 'فرع الدقي' }, row)
  const merged = { ...row, ...patch }
  assert.deepEqual(serviceForm(merged), { ...form, where: 'فرع الدقي' })
})

test('editing a researched field invalidates its verification scope', () => {
  const row = researched()
  const { patch, changed } = serviceDraft({ ...serviceForm(row), where: 'فرع الدقي' }, row, '2026-12-07T00:00:00.000Z')
  assert.deepEqual(changed, ['where'])
  assert.equal(patch.where, 'فرع الدقي')
  assert.deepEqual(patch.checkedFields, [])
  assert.ok(patch.unresolvedFields.includes('where'))
  assert.deepEqual(patch.contentEdit.fields, ['where'])
  assert.equal(patch.contentEdit.verification, 'unconfirmed')
})

test('an empty box on a row that never had the field is not written', () => {
  const row = { name: 'خدمة', source: 'https://example.gov/x', docs: [], steps: [], fees: [] }
  const { patch, changed } = serviceDraft({ ...serviceForm(row), note: 'ملاحظة' }, row)
  assert.deepEqual(changed, ['note'])
  for (const key of ['where', 'office', 'duration', 'warning', 'sourceNote', 'channelNote', 'nameEn', 'channel', 'options', 'sources'])
    assert.equal(key in patch, false, `${key} must stay absent`)
})

test('clearing a field the row did have writes the empty value, so research shows through again', () => {
  const row = researched()
  const { patch } = serviceDraft({ ...serviceForm(row), warning: '' }, row)
  assert.equal(patch.warning, '')
})

test('service options keep their provenance when untouched and lose it when changed', () => {
  const row = researched()
  const same = optionLines(optionsText(row.options), row.options)
  assert.equal(same[0].feeState, 'current')
  assert.equal(same[0].feeSourceUrl, 'https://example.gov/fees')
  const changed = optionLines('عادي|905|3 إلى 7 أيام|في المكتب', row.options)
  assert.equal(changed[0].feeEgp, 905)
  assert.equal(changed[0].channel, 'office')
  assert.equal(changed[0].feeState, 'unconfirmed')
  assert.equal(changed[0].feeSourceUrl, undefined)
})

test('service options are written in the app language and read back as ids', () => {
  assert.equal(channelCode('أونلاين'), 'online')
  assert.equal(channelCode('في المكتب'), 'office')
  assert.equal(channelCode('أونلاين أو مكتب'), 'both')
  assert.equal(channelCode('كلام تاني'), '')
  assert.deepEqual(optionLines('عادي|705||أونلاين'), [{ label: 'عادي', feeEgp: 705, duration: '', channel: 'online', feeState: 'unconfirmed' }])
  assert.deepEqual(optionLines('مجاني|||'), [{ label: 'مجاني', feeEgp: null, duration: '', feeState: 'unconfirmed' }])
})

test('a service option without a name or with a non-numeric price is refused', () => {
  assert.throws(() => optionLines('|705'), /نوع خدمة/)
  assert.throws(() => optionLines('عادي|سبعمية'), /رقم/)
})

test('sources need a real https link, and the label is optional', () => {
  assert.deepEqual(sourceLines('الموقع الرسمي|https://example.gov/x'), [{ label: 'الموقع الرسمي', url: 'https://example.gov/x' }])
  assert.deepEqual(sourceLines('https://example.gov/x'), [{ label: '', url: 'https://example.gov/x' }])
  assert.throws(() => sourceLines('الموقع|http://example.gov/x'), /HTTPS/)
  assert.throws(() => sourceLines('الموقع'), /HTTPS/)
  assert.equal(sourceLines(sourcesText(researched().sources), researched().sources)[0].url, 'https://example.gov/passport')
})

test('a baseline whose channel is not one the app knows is refused instead of overwritten', () => {
  assert.equal(validServiceEditorRow({ channel: 'online' }), true)
  assert.equal(validServiceEditorRow({ channel: 'phone' }), false)
  assert.equal(validServiceEditorRow({ sources: [{ label: 'x' }] }), false)
  assert.equal(validServiceEditorRow({ options: 'عادي' }), false)
})

test('every editor field has one Arabic label, and no label mixes scripts', () => {
  const source = readFileSync(new URL('../src/admin/AdminServices.jsx', import.meta.url), 'utf8')
  const line = source.split('\n').find(entry => entry.startsWith('const labels={'))
  assert.ok(line, 'labels map not found')
  const labels = Object.fromEntries([...line.matchAll(/(\w+):'([^']*)'/g)].map(m => [m[1], m[2]]))
  const arabic = /[\u0600-\u06ff]/, latin = /[A-Za-z]/
  for (const key of Object.keys(EMPTY_SERVICE_FORM)) {
    if (key === 'requestCases') continue
    assert.ok(labels[key], `missing label for ${key}`)
    assert.ok(arabic.test(labels[key]), `${key} label is not Arabic`)
    assert.ok(!latin.test(labels[key]), `${key} label mixes Arabic and English`)
  }
})
