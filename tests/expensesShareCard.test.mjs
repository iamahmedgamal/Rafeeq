import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { expensesShareCardSpec } from '../src/utils/expensesShare.js'

const sum = {
  spent: 2450.5, today: 120, count: 14,
  cats: [{ id: 'food', total: 1200 }, { id: 'transport', total: 800.5 }, { id: 'home', total: 450 }, { id: 'other', total: 0 }]
}
const period = { start: '2026-10-27', end: '2026-11-27', startDay: 27 }

test('the share card spec mirrors the screen summary', () => {
  const s = expensesShareCardSpec({ sum, period, lastDay: '2026-11-26' })
  assert.equal(s.name, 'ملخص مصروفاتك')
  assert.match(s.subtitle, /من 27 أكتوبر لحد 26 نوفمبر/)
  assert.match(s.subtitle, /2,450\.50 ج\.م/)
  assert.deepEqual(s.docs, ['أكل وشرب: 1,200.00 ج.م', 'مواصلات: 800.50 ج.م', 'البيت: 450.00 ج.م'])
  assert.equal(s.steps.length, 2)
  assert.match(s.steps[0], /120\.00 ج\.م/)
  assert.match(s.steps[1], /14 عملية/)
  for (const v of [s.badge, s.name, s.subtitle, s.detailsTitle, s.stepsTitle, ...s.docs, ...s.steps]) {
    assert.ok(v && !/undefined|NaN|null/.test(v), 'bad value: ' + v)
  }
})

test('no rows means no card, never an empty one', () => {
  assert.equal(expensesShareCardSpec({ sum: { spent: 0, today: 0, count: 0, cats: [] }, period, lastDay: '2026-11-26' }), null)
  assert.equal(expensesShareCardSpec({}), null)
  assert.equal(expensesShareCardSpec({ sum, period: null }), null)
})

test('unknown categories still get a label', () => {
  const s = expensesShareCardSpec({ sum: { spent: 50, today: 0, count: 1, cats: [{ id: 'zzz', total: 50 }] }, period, lastDay: '2026-11-26' })
  assert.deepEqual(s.docs, ['أخرى: 50.00 ج.م'])
})

test('Expenses wires the button to the same summary the screen shows', () => {
  const src = readFileSync(new URL('../src/components/Expenses.jsx', import.meta.url), 'utf8')
  assert.match(src, /import \{ expensesShareCardSpec \} from '\.\.\/utils\/expensesShare'/)
  assert.match(src, /import \{ generateServiceSummaryCardPng, shareOrDownloadPngBlob \} from '\.\.\/utils\/familyCard'/)
  assert.match(src, /expensesShareCardSpec\(\{sum,period,lastDay\}\)/)
  assert.match(src, /شارك ملخص الشهر ككارت/)
  assert.match(src, /rafeeq-expenses-'\+todayKey\+'\.png/)
})
