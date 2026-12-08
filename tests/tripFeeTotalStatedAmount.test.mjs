import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as fees from '../src/utils/fees.js'
const { tripFeeTotals, tripFeeLine, feeStateTag, feeStatesAmount } = fees

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
const feeNum = p => { const n = parseInt(String(p).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n }

// The live services collection carries one fee row per speed for بطاقة الرقم القومي, each with state
// 'reported', a source URL and a read date. The row on the trips screen printed «عادية 50 ج» while the total
// under it printed «0 ج + 1 مشاوير رسومها مش معلنة». Same fee, two answers. This file holds the two together.
const REPORTED_50 = { label: 'عادية', price: '50', state: 'reported', sourceUrl: 'https://www.vetogate.com/5756380', sourceDate: '2026-10-24' }
const NO_TARIFF = { label: 'رسم البطاقة', price: '', state: 'not_published' }

test('a dated reported fee is added to the trips total instead of counted as unannounced', () => {
  assert.deepEqual(tripFeeTotals([REPORTED_50], feeNum), { total: 50, unknown: 0 })
})

test('the row and the total state the same fee for a reported amount', () => {
  const { total, unknown } = tripFeeTotals([REPORTED_50], feeNum)
  assert.equal(total, 50, 'the total adds the number the row prints')
  assert.equal(unknown, 0, 'and does not call that same fee unannounced')
  assert.match(tripFeeLine(REPORTED_50), /عادية 50 ج/)
  assert.ok(tripFeeLine(REPORTED_50).includes(feeStateTag(REPORTED_50)), 'the row names the state the amount came from')
  assert.equal(feeStateTag(REPORTED_50), 'مصدر صحفي')
})

test('one predicate decides both the row and the total', () => {
  assert.equal(feeStatesAmount(REPORTED_50), true)
  assert.equal(feeStatesAmount(NO_TARIFF), false)
  assert.equal(feeStatesAmount({ label: 'أ', price: '350', state: 'undated' }), false)
  assert.equal(feeStatesAmount({ label: 'أ', price: '50' }), false, 'a bare number with no state states nothing')
  assert.equal(feeStatesAmount(undefined), false)
})

test('a fee with no announced amount is still unspecified, and the row does not print a bare currency sign', () => {
  assert.deepEqual(tripFeeTotals([NO_TARIFF], feeNum), { total: 0, unknown: 1 })
  const line = tripFeeLine(NO_TARIFF)
  assert.match(line, /رسم البطاقة/)
  assert.ok(!/\sج\s*$/.test(line), `the row printed a currency sign with no number in front of it: ${line}`)
})

test('undated, conflicting and stateless amounts never reach the total', () => {
  const fees = [{ label: 'أ', price: '350', state: 'undated' }, { label: 'ب', price: 'تعارض', state: 'conflict' }, { label: 'ج', price: '50' }]
  assert.deepEqual(tripFeeTotals(fees, feeNum), { total: 0, unknown: 3 })
})

test('a rate stays out of the total even when its state states an amount', () => {
  assert.deepEqual(tripFeeTotals([{ label: 'ضريبة عقارات', price: '10% من وعاء الضريبة', state: 'reported' }], feeNum), { total: 0, unknown: 1 })
})

test('a reported fee and an unannounced one on the same trip are counted apart', () => {
  assert.deepEqual(tripFeeTotals([REPORTED_50, NO_TARIFF], feeNum), { total: 50, unknown: 1 })
})

test('the trips row builds its fee fragment through tripFeeLine', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('tripFeeRows(f,'), 'the row uses the shared two-line reader')
  assert.ok(!src.includes('· الرسوم: ${f.label} ${f.price} ج'), 'the row no longer prints its own amount')
})
