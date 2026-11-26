import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseAppDeepLink } from '../src/utils/appDeepLinks.js'
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
test('expenses is its own Home entry and page, not a tab inside bills', () => {
  assert.ok(/\{id:'expenses',t:'مصروفاتك'/.test(app))
  assert.ok(app.includes("{tab==='expenses'&&<Expenses"))
  assert.ok(app.includes("{tab==='bills'&&<BillCalculator"))
  assert.ok(!app.includes("aria-label=\"الفواتير والمصروفات\""))
})
test('widget and notification links to expenses open the expenses page', () => {
  assert.deepEqual(parseAppDeepLink('eg.rafeeq.app://open?tab=bills&sub=expenses&add=1'), { targetTab: 'expenses', billsSub: 'expenses', expenseAdd: true })
  assert.equal(parseAppDeepLink('eg.rafeeq.app://open?tab=expenses').targetTab, 'expenses')
})
