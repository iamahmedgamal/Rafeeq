import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_AMOUNT, cairoDateKey, inPeriod, makeExpense, periodFor, summarize, updateExpense
} from '../src/utils/expensesStore.js'

const NOW = new Date('2026-11-30T12:00:00+02:00')
const rows = () => ([
  { id: 'ex_a', amount: 150, category: 'food', note: 'فطار', date: '2026-11-28', createdAt: 1000 },
  { id: 'ex_b', amount: 60, category: 'transport', note: '', date: '2026-11-29', createdAt: 2000 },
  { id: 'ex_c', amount: 400, category: 'home', note: 'غاز', date: '2026-10-15', createdAt: 3000 }
])

test('updateExpense edits amount, category, note and date, keeping id and createdAt', () => {
  const r = updateExpense(rows(), 'ex_a', { amount: '٢٥٠٫٥', category: 'health', note: '  دوا  ', date: '2026-11-30' })
  assert.equal(r.ok, true)
  const edited = r.rows.find(x => x.id === 'ex_a')
  assert.equal(edited.amount, 250.5)
  assert.equal(edited.category, 'health')
  assert.equal(edited.note, 'دوا')
  assert.equal(edited.date, '2026-11-30')
  assert.equal(edited.createdAt, 1000)
  // other rows untouched
  assert.deepEqual(r.rows.find(x => x.id === 'ex_b'), rows().find(x => x.id === 'ex_b'))
})

test('updateExpense keeps the entry date when the passed date is invalid, never today', () => {
  const r = updateExpense(rows(), 'ex_b', { amount: 60, category: 'transport', note: '', date: '30-11-2026' })
  assert.equal(r.ok, true)
  assert.equal(r.rows.find(x => x.id === 'ex_b').date, '2026-11-29')
  const r2 = updateExpense(rows(), 'ex_b', { amount: 60, category: 'transport', note: '', date: '' })
  assert.equal(r2.rows.find(x => x.id === 'ex_b').date, '2026-11-29')
})

test('updateExpense rejects bad amounts with the same errors as makeExpense', () => {
  for (const amount of ['', 'abc', '0', '-50', 0, -1]) {
    assert.equal(updateExpense(rows(), 'ex_a', { amount }).error, 'amount')
  }
  assert.equal(updateExpense(rows(), 'ex_a', { amount: MAX_AMOUNT + 1 }).error, 'amount_too_large')
})

test('updateExpense returns missing for an unknown id and leaves rows alone', () => {
  const before = rows()
  const r = updateExpense(before, 'ex_nope', { amount: 10 })
  assert.deepEqual(r, { ok: false, error: 'missing' })
})

test('updateExpense maps an unknown category to other and trims the note to 80 chars', () => {
  const r = updateExpense(rows(), 'ex_a', { amount: 10, category: 'space-travel', note: 'س'.repeat(120) })
  const edited = r.rows.find(x => x.id === 'ex_a')
  assert.equal(edited.category, 'other')
  assert.equal(edited.note.length, 80)
})

test('an edit that moves the date out of the period updates the summary', () => {
  const todayKey = cairoDateKey(NOW)
  assert.equal(todayKey, '2026-11-30')
  const period = periodFor(todayKey, 1)
  const before = summarize(rows(), period, todayKey)
  assert.equal(before.spent, 210)
  const r = updateExpense(rows(), 'ex_b', { amount: 60, category: 'transport', note: '', date: '2026-10-20' })
  const after = summarize(r.rows, period, todayKey)
  assert.equal(after.spent, 150)
  assert.equal(after.count, 1)
  assert.equal(inPeriod('2026-10-20', period), false)
})

test('makeExpense accepts an explicit past date from the picker', () => {
  const r = makeExpense({ amount: '75', category: 'food', note: '', date: '2026-11-01' }, NOW)
  assert.equal(r.ok, true)
  assert.equal(r.entry.date, '2026-11-01')
  // and still falls back to today when the control hands over garbage
  const r2 = makeExpense({ amount: '75', category: 'food', note: '', date: 'not-a-date' }, NOW)
  assert.equal(r2.entry.date, '2026-11-30')
})
