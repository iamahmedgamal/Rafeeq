import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EXPENSES_DELETED_KEY, deleteExpense, expenseTombstones,
  loadExpenses, recordExpenseDeletion, saveExpenses,
} from '../src/utils/expensesStore.js'
import { BACKUP_KEYS } from '../src/utils/dataBackup.js'

const mem = () => {
  const m = new Map()
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  }
}
const row = (id, amount = 45) => ({ id, amount, category: 'transport', note: 'مترو', date: '2026-12-05', createdAt: 1 })

test('the sidecar uses the native key and shape', () => {
  assert.equal(EXPENSES_DELETED_KEY, 'rfq_expenses_deleted_v1')
  const st = mem()
  recordExpenseDeletion('e1', st, 400)
  assert.equal(st.getItem('rfq_expenses_deleted_v1'), '[{"id":"e1","deletedAt":400}]')
})

test('deleteExpense tombstones first and returns the filtered list', () => {
  const st = mem()
  const rows = [row('e1'), row('e2', 60)]
  saveExpenses(rows, st)
  const next = deleteExpense(rows, 'e1', st, 500)
  assert.deepEqual(next.map(r => r.id), ['e2'])
  assert.equal(expenseTombstones(st).get('e1'), 500)
  saveExpenses(next, st)
  assert.deepEqual(loadExpenses(st).map(r => r.id), ['e2'])
})

test('a restored copy of a deleted row does not come back', () => {
  const st = mem()
  saveExpenses([row('e1'), row('e2', 60)], st)
  saveExpenses(deleteExpense(loadExpenses(st), 'e1', st, 500), st)
  // Another device's copy lands in the local log again (restore merge).
  st.setItem('rfq_expenses_v1', JSON.stringify([row('e1'), row('e2', 60)]))
  assert.deepEqual(loadExpenses(st).map(r => r.id), ['e2'])
  // And saving that merged list does not write the deleted row back either.
  saveExpenses([row('e1'), row('e2', 60)], st)
  assert.deepEqual(JSON.parse(st.getItem('rfq_expenses_v1')).map(r => r.id), ['e2'])
})

test('the newest stamp per id wins and rows stay sorted by deletion time', () => {
  const st = mem()
  recordExpenseDeletion('e2', st, 900)
  recordExpenseDeletion('e1', st, 400)
  recordExpenseDeletion('e2', st, 100)
  assert.deepEqual(JSON.parse(st.getItem(EXPENSES_DELETED_KEY)), [
    { id: 'e1', deletedAt: 400 },
    { id: 'e2', deletedAt: 900 },
  ])
})

test('a corrupt sidecar means no tombstones known, never a crash', () => {
  const st = mem()
  st.setItem(EXPENSES_DELETED_KEY, '{bad')
  assert.equal(expenseTombstones(st).size, 0)
  saveExpenses([row('e1')], st)
  assert.equal(loadExpenses(st).length, 1)
  st.setItem(EXPENSES_DELETED_KEY, '[{"id":"","deletedAt":1},{"deletedAt":2},null,{"id":"e1"}]')
  assert.deepEqual([...expenseTombstones(st).entries()], [['e1', 0]])
  assert.deepEqual(loadExpenses(st), [])
})

test('the encrypted backup carries the tombstones with the rows', () => {
  assert.ok(BACKUP_KEYS.includes('rfq_expenses_deleted_v1'))
})
