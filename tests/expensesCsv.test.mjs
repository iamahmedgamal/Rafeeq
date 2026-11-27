import test from 'node:test'
import assert from 'node:assert/strict'
import { expensesToCsv } from '../src/utils/expensesCsv.js'
test('expenses csv is sorted, escaped and uses latin digits', () => {
  const out = expensesToCsv([
    { id: 'b', amount: 20.5, category: 'transport', note: '=HYPERLINK("x")', date: '2026-11-02', createdAt: 2 },
    { id: 'a', amount: 150, category: 'food', note: 'غدا', date: '2026-11-01', createdAt: 1 },
    { id: 'c', amount: 'bad', category: 'food', date: '2026-11-03' }
  ])
  const lines = out.replace('\uFEFF', '').trim().split('\r\n')
  assert.equal(lines.length, 3)
  assert.equal(lines[0], '"date","category","amount_egp","note"')
  assert(lines[1].startsWith('"2026-11-01"') && lines[1].includes(',150.00,'))
  assert(lines[2].includes(',20.50,') && lines[2].includes(`"'=HYPERLINK`))
  assert(!/[\u0660-\u0669]/.test(out))
})
