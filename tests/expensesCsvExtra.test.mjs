import test from 'node:test'
import assert from 'node:assert/strict'
import { expensesToCsv } from '../src/utils/expensesCsv.js'

test('CSV has the BOM, header, one row per valid entry, oldest first', () => {
  const csv = expensesToCsv([
    { id: 'b', amount: 50.5, category: 'transport', date: '2026-11-03', createdAt: 2, note: 'مترو' },
    { id: 'a', amount: 120, category: 'food', date: '2026-11-02', createdAt: 1, note: 'عيش و جبنة' },
    { id: 'c', amount: 'x', category: 'food', date: '2026-11-04', createdAt: 3 },
    null
  ])
  assert.ok(csv.startsWith('\uFEFF"date","category","amount_egp","note"\r\n'))
  const lines = csv.trim().split('\r\n')
  assert.equal(lines.length, 3)
  assert.equal(lines[1], '"2026-11-02","أكل وشرب",120.00,"عيش و جبنة"')
  assert.equal(lines[2], '"2026-11-03","مواصلات",50.50,"مترو"')
})

test('quotes and commas inside a note are escaped', () => {
  const csv = expensesToCsv([{ id: 'a', amount: 10, category: 'other', date: '2026-11-02', note: 'قال "أهلا", مرتين' }])
  assert.ok(csv.includes('"قال ""أهلا"", مرتين"'), csv)
})

test('a note that starts like a spreadsheet formula is neutralized', () => {
  const csv = expensesToCsv([{ id: 'a', amount: 10, category: 'other', date: '2026-11-02', note: '=SUM(A1:A9)' }])
  assert.ok(csv.includes('"\'=SUM(A1:A9)"'), csv)
})

test('empty input still yields a readable file', () => {
  const csv = expensesToCsv([])
  assert.ok(csv.startsWith('\uFEFF'))
  assert.equal(csv.trim().split('\r\n').length, 1)
})
