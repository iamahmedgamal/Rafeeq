import test from 'node:test'
import assert from 'node:assert/strict'
import { periodFor, makeExpense, summarize, loadExpenses, saveExpenses, loadStartDay, saveStartDay, clampStartDay, expensesWidgetData, cairoDateKey, isDateKey, fmtMoney } from '../src/utils/expensesStore.js'

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) } }

test('period starts on the configured day and rolls over months and years', () => {
  assert.deepEqual(periodFor('2026-11-26', 1), { start: '2026-11-01', end: '2026-12-01', startDay: 1 })
  assert.deepEqual(periodFor('2026-11-26', 27), { start: '2026-10-27', end: '2026-11-27', startDay: 27 })
  assert.deepEqual(periodFor('2026-11-27', 27), { start: '2026-11-27', end: '2026-12-27', startDay: 27 })
  assert.deepEqual(periodFor('2026-01-05', 10), { start: '2025-12-10', end: '2026-01-10', startDay: 10 })
  assert.deepEqual(periodFor('2026-12-31', 15), { start: '2026-12-15', end: '2027-01-15', startDay: 15 })
  assert.equal(periodFor('nope', 1), null)
})

test('start day is clamped to 1..28 so every month has it', () => {
  assert.equal(clampStartDay(31), 28)
  assert.equal(clampStartDay(0), 1)
  assert.equal(clampStartDay('abc'), 1)
  assert.equal(clampStartDay('15'), 15)
})

test('makeExpense validates the amount and category', () => {
  const now = new Date('2026-11-26T10:00:00Z')
  const ok = makeExpense({ amount: '١٥٠٫٥', category: 'food', note: '  عيش  ' }, now)
  assert.equal(ok.ok, true)
  assert.equal(ok.entry.amount, 150.5)
  assert.equal(ok.entry.note, 'عيش')
  assert.equal(ok.entry.date, '2026-11-26')
  assert.equal(makeExpense({ amount: 'abc' }, now).ok, false)
  assert.equal(makeExpense({ amount: 0 }, now).ok, false)
  assert.equal(makeExpense({ amount: -5 }, now).ok, false)
  assert.equal(makeExpense({ amount: 1e9 }, now).error, 'amount_too_large')
  assert.equal(makeExpense({ amount: 5, category: 'bogus' }, now).entry.category, 'other')
  assert.equal(makeExpense({ amount: 5, date: '2026-02-30' }, now).entry.date, '2026-11-26')
})

test('Cairo date key follows Cairo time, not UTC', () => {
  assert.equal(cairoDateKey(new Date('2026-11-26T22:30:00Z')), '2026-11-27')
  assert.equal(isDateKey('2026-02-29'), false)
  assert.equal(isDateKey('2028-02-29'), true)
})

test('summary only counts entries inside the period', () => {
  const p = periodFor('2026-11-26', 10)
  const rows = [
    { id: 'a', amount: 100, category: 'food', date: '2026-11-10', createdAt: 1 },
    { id: 'b', amount: 50.25, category: 'food', date: '2026-11-26', createdAt: 2 },
    { id: 'c', amount: 30, category: 'home', date: '2026-11-09', createdAt: 3 },
    { id: 'd', amount: 70, category: 'zzz', date: '2026-12-09', createdAt: 4 },
    { id: 'e', amount: 70, category: 'zzz', date: '2026-12-10', createdAt: 5 }
  ]
  const s = summarize(rows, p, '2026-11-26')
  assert.equal(s.spent, 220.25)
  assert.equal(s.today, 50.25)
  assert.equal(s.count, 3)
  assert.deepEqual(s.cats.map(c => c.id), ['food', 'other'])
  assert.deepEqual(s.rows.map(r => r.id), ['d', 'b', 'a'])
})

test('storage drops corrupt rows and survives bad JSON', () => {
  const st = mem()
  st.setItem('rfq_expenses_v1', '{bad')
  assert.deepEqual(loadExpenses(st), [])
  saveExpenses([{ id: 'a', amount: 5, category: 'food', date: '2026-11-01' }, { id: 'b', amount: 'x', date: '2026-11-01' }, null], st)
  assert.equal(loadExpenses(st).length, 1)
  assert.equal(loadStartDay(st), 1)
  saveStartDay(40, st)
  assert.equal(loadStartDay(st), 28)
})

test('widget data carries the period end so the widget can zero itself', () => {
  const st = mem()
  saveStartDay(5, st)
  saveExpenses([{ id: 'a', amount: 1250, category: 'food', date: '2026-11-10', createdAt: 1 }], st)
  const w = expensesWidgetData(st, new Date('2026-11-26T09:00:00Z'))
  assert.equal(w.expMain, '1,250.00 ج.م')
  assert.equal(w.expPeriodEnd, '2026-12-05')
  assert.equal(w.expStartDay, '5')
  assert.match(w.expSub, /^من 5 نوفمبر/)
  assert.equal(fmtMoney(12.5), '12.50')
  assert.equal(fmtMoney(120), '120.00')
  assert.equal(fmtMoney(1000000), '1,000,000.00')
  assert.equal(fmtMoney(1400.5), '1,400.50')
})
