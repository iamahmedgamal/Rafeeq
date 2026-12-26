import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { normalizeOptions } from '../src/utils/serviceTemplate.js'
import { feeStateOf } from '../src/utils/feeState.js'

// 26 Dec 2026 (main): «اتأكد إن الـ٥٥ والـ٩ معروضين للمستخدم كـ«مش منشور» مش صفر ومش فاضي — لو أي واحد فيهم بيظهر
// كـ«٠ ج.م» ده عيب حقيقي يتصلح». Measured on the day: 103 services carry option rows, 72 of those rows hold no
// published figure, and every one of them reads as an absence with a reason - never as a zero and never as a blank.
// This test is what keeps it that way as rows are added.

const ABSENCE_BADGES = new Set(['الجهة مش ناشرة', 'مفيش رسم بطبيعته'])

function rowsOf(service) {
  const fees = Array.isArray(service.fees) ? service.fees : []
  return normalizeOptions(service, null, fees).map(option => ({ option, raw: fees[option.idx] || {} }))
}

test('a row with no published figure says why, and never shows a number it does not have', () => {
  let absent = 0
  for (const service of BUILTIN) {
    for (const { option, raw } of rowsOf(service)) {
      const amount = String(option.fee || '').trim()
      // A zero is the failure this guards: an amount the app does not have must never render as one it does.
      assert.equal(/^0(\.0+)?\s*(جنيه|ج\.م)?$/.test(amount), false, service.id + ': a fee row rendered as zero')
      if (amount) continue
      absent += 1
      const badge = (feeStateOf({ ...option, state: raw.state }) || {}).badge || ''
      assert.ok(ABSENCE_BADGES.has(badge), service.id + ' / ' + option.label + ': a row with no figure reads as «' + badge + '»')
      // A row with no figure must still say something: a bare label reads as a price someone forgot to print.
      assert.ok(String(option.label || '').trim().length > 0, service.id + ': a fee row has neither a figure nor a label')
    }
  }
  assert.ok(absent > 0, 'no row without a figure was found, so this test proved nothing')
})

test('every service that carries a fee row renders at least one option', () => {
  for (const service of BUILTIN) {
    const fees = Array.isArray(service.fees) ? service.fees : []
    if (!fees.length) continue
    assert.ok(rowsOf(service).length > 0, service.id + ': fee rows that never reach the screen')
  }
})
