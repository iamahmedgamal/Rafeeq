import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeOptions, shortSpeedLabel, durationFromLabel, durationText, docText, docCondition, channelBadge } from '../src/utils/serviceTemplate.js'

test('speed labels shorten to the four template names', () => {
  assert.equal(shortSpeedLabel('خدمة عاجل (التسليم يوم العمل التالي)'), 'مستعجل')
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
