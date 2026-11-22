import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAmount, sumSmartExpenses, sumTransitExpenses, monthBudget } from '../src/utils/budgetTotals.js'

test('amounts: typed Arabic digits and separators count, junk and non-positive never do', () => {
  assert.equal(parseAmount('١٢٠٠'), 1200)
  assert.equal(parseAmount('1,200'), 1200)
  assert.equal(parseAmount('12٫5'), 12.5)
  assert.ok(Number.isNaN(parseAmount('abc')) && Number.isNaN(parseAmount('1e3')) && Number.isNaN(parseAmount('-5')) && Number.isNaN(parseAmount(null)))
  assert.equal(sumSmartExpenses([{ amount: -50 }, { amount: 0 }, { amount: 'x' }]), 0)
})

test('totals are rounded to piastres so 0.1 + 0.2 shows 0.3', () => {
  assert.equal(sumSmartExpenses([{ amount: 0.1 }, { amount: 0.2 }]), 0.3)
  assert.equal(sumTransitExpenses([{ cost: '6' }, { fare: 4.1 }, { cost: 0.2 }]), 10.3)
  assert.equal(monthBudget([{ date: '2026-11-04', amount: 0.1 }], [{ at: '2026-11-05T10:00:00Z', cost: 0.2 }], '2026-11').spending, 0.3)
})
