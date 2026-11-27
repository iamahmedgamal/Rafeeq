import test from 'node:test'
import assert from 'node:assert/strict'
import { loadExpenses, saveExpenses, summarize, periodFor, migrateLegacyExpenses, EXPENSES_KEY, LEGACY_EXPENSES_KEY } from '../src/utils/expensesStore.js'

const mem = (seed = {}) => { const m = { ...seed }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v) }, raw: m } }

test('old Bills-screen log merges into the Expenses store once, nothing lost, old key kept as backup', () => {
  const legacy = [
    { id: 'exp_1767225600000_1', amount: 150, category: 'transit', note: 'بنزين', categoryLabel: '🚗 مواصلات', date: '2026-11-10', kind: 'expense' },
    { id: 'exp_1767225600000_2', amount: 3000, category: 'other', note: 'مرتب', date: '2026-11-01', kind: 'income' },
    { id: 'x', amount: 'bad' }
  ]
  const st = mem({ [LEGACY_EXPENSES_KEY]: JSON.stringify(legacy), [EXPENSES_KEY]: JSON.stringify([{ id: 'ex_a', amount: 20, category: 'food', note: '', date: '2026-11-11', createdAt: 1 }]) })
  assert.equal(migrateLegacyExpenses(st), 2)
  assert.equal(migrateLegacyExpenses(st), 0)
  const rows = loadExpenses(st)
  assert.equal(rows.length, 3)
  assert.equal(rows.find(r => r.note === 'بنزين').category, 'transport')
  assert.equal(JSON.parse(st.raw[LEGACY_EXPENSES_KEY]).length, 3)
  const s = summarize(rows, periodFor('2026-11-15', 1), '2026-11-15')
  assert.equal(s.spent, 170)
  assert.equal(s.count, 2)
  assert.ok(saveExpenses(rows, st))
})
