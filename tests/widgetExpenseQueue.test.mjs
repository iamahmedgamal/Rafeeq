import test from 'node:test'
import assert from 'node:assert/strict'
import { drainWidgetExpenses } from '../src/utils/widgetExpenseQueue.js'
import { EXPENSES_KEY } from '../src/utils/expensesStore.js'

const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) } }
const plugin = items => { const acked = []; return { acked, getPendingExpenses: async () => ({ items }), ackPendingExpenses: async ({ ids }) => acked.push(...ids) } }

test('drain adds valid entries with native ids, acks all ids incl. invalid ones', async () => {
  const s = mem()
  const p = plugin([
    { id: 'ex_w1', amount: 45.5, category: 'food', note: 'عيش', date: '2026-12-02', createdAt: 1000 },
    { id: 'ex_w2', amount: 0, category: 'food', date: '2026-12-02' },
    { id: 'ex_w3', amount: 10, category: 'nonsense', date: '2026-12-02' }
  ])
  assert.equal(await drainWidgetExpenses(p, s), 2)
  const rows = JSON.parse(s.getItem(EXPENSES_KEY))
  assert.deepEqual(rows.map(r => r.id).sort(), ['ex_w1', 'ex_w3'])
  assert.equal(rows.find(r => r.id === 'ex_w1').createdAt, 1000)
  assert.equal(rows.find(r => r.id === 'ex_w3').category, 'other')
  assert.deepEqual(p.acked.sort(), ['ex_w1', 'ex_w2', 'ex_w3'])
})

test('drain twice never duplicates (crash before ack)', async () => {
  const s = mem()
  const items = [{ id: 'ex_w9', amount: 20, category: 'food', date: '2026-12-02', createdAt: 5 }]
  assert.equal(await drainWidgetExpenses(plugin(items), s), 1)
  assert.equal(await drainWidgetExpenses(plugin(items), s), 0)
  assert.equal(JSON.parse(s.getItem(EXPENSES_KEY)).length, 1)
})

test('drain is a no-op without the plugin or with an empty queue', async () => {
  assert.equal(await drainWidgetExpenses(null, mem()), 0)
  assert.equal(await drainWidgetExpenses(plugin([]), mem()), 0)
})

test('widget quick-add chips use exactly the app expense categories (ids and labels)', async () => {
  const { readFileSync } = await import('node:fs')
  const { EXPENSE_CATS } = await import('../src/utils/expensesStore.js')
  const java = readFileSync(new URL('../android-src/eg/rafeeq/app/ExpenseQuickAddActivity.java', import.meta.url), 'utf8')
  const block = java.slice(java.indexOf('CATS = {'), java.indexOf('};', java.indexOf('CATS = {')))
  const pairs = [...block.matchAll(/\{"([a-z]+)",\s*"([^"]+)"\}/g)].map(m => [m[1], m[2]])
  assert.deepEqual(pairs, EXPENSE_CATS.map(c => [c.id, c.label]))
})

test('prayer widget never lets an empty stored timezone reach TimeZone (GMT fallback)', async () => {
  const { readFileSync } = await import('node:fs')
  const java = readFileSync(new URL('../android-src/eg/rafeeq/app/PrayerWidgetProvider.java', import.meta.url), 'utf8')
  const reads = java.match(/getString\("prayerTimezone"[^;]*;\n[^\n]*/g) || []
  assert.equal(reads.length, 2)
  for (const r of reads) assert.match(r, /isEmpty\(\)/)
})
