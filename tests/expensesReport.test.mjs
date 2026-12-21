import test from 'node:test'
import assert from 'node:assert/strict'
import { expensesReportData, expensesReportHtml, previousPeriod } from '../src/utils/expensesReport.js'
import { periodFor } from '../src/utils/expensesStore.js'

const period = periodFor('2026-11-28', 1)
const rows = [
  { date: '2026-11-03', category: 'food', amount: 100, note: '<b>x</b>' },
  { date: '2026-11-10', category: 'food', amount: 50 },
  { date: '2026-11-12', category: 'transport', amount: 200 },
  { date: '2026-10-20', category: 'food', amount: 300 },
  { date: '2026-12-01', category: 'food', amount: 999 },
  { date: '2026-11-15', category: 'food', amount: 'bad' }
]
test('monthly report totals the period, by category, against the previous period', () => {
  assert.deepEqual(previousPeriod(period), { start: '2026-10-01', end: '2026-11-01' })
  const d = expensesReportData(rows, period)
  assert.equal(d.count, 3); assert.equal(d.total, 350); assert.equal(d.previousTotal, 300)
  assert.equal(d.cats[0].total, 200); assert.equal(d.top[0].amount, 200)
})
test('report html escapes notes, uses Latin digits and keeps the data on the device', () => {
  const html = expensesReportHtml(rows, period)
  assert.ok(!html.includes('<b>x</b>') && html.includes('&lt;b&gt;'))
  assert.ok(html.includes('350.00') && !/[٠-٩]/.test(html))
  // The sentence the report prints about itself: it was built on the device. It is not a claim that the rows
  // never left it (they are synced to the account), so the pin names exactly what the words say.
  assert.ok(html.includes('التقرير اتجهز على جهازك.'))
  assert.ok(expensesReportHtml([], period).includes('مفيش مصروفات مسجلة'))
})
