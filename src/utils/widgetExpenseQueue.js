import { makeExpense, loadExpenses, saveExpenses } from './expensesStore.js'

/**
 * Moves expenses added from the home-screen widget (kept natively in a pending queue) into the app's list.
 * `plugin` is the WidgetBridge plugin; `storage` is optional (tests). Returns how many entries were added.
 * Every pending id is acknowledged once the list is saved, including invalid ones, so a bad entry never blocks the queue.
 * Entries keep their native id, so running this twice (or after a crash before the ack) never duplicates a row.
 */
export async function drainWidgetExpenses(plugin, storage) {
  if (!plugin?.getPendingExpenses || !plugin?.ackPendingExpenses) return 0
  let items
  try { items = (await plugin.getPendingExpenses())?.items } catch { return 0 }
  if (!Array.isArray(items) || !items.length) return 0
  const rows = loadExpenses(storage)
  const have = new Set(rows.map(r => r.id))
  const fresh = []
  const ids = []
  for (const it of items) {
    if (!it || typeof it.id !== 'string') continue
    ids.push(it.id)
    if (have.has(it.id)) continue
    const made = makeExpense({ amount: it.amount, category: it.category, note: it.note, date: it.date })
    if (!made.ok) continue
    const entry = { ...made.entry, id: it.id }
    if (Number.isFinite(it.createdAt) && it.createdAt > 0) entry.createdAt = it.createdAt
    have.add(entry.id)
    fresh.push(entry)
  }
  if (fresh.length && !saveExpenses([...rows, ...fresh], storage)) return 0
  if (ids.length) { try { await plugin.ackPendingExpenses({ ids }) } catch {} }
  return fresh.length
}
