/** Deterministic, defensive totals shared by the household budget UI. */
export function sumSmartExpenses(expenses = []) {
  if (!Array.isArray(expenses)) return 0
  return expenses.reduce((sum, item) => {
    const amount = Number(item?.amount)
    return Number.isFinite(amount) && amount > 0 ? sum + amount : sum
  }, 0)
}

/** Supports the current transit logger schema and the legacy fare field. */
export function sumTransitExpenses(entries = []) {
  if (!Array.isArray(entries)) return 0
  return entries.reduce((sum, entry) => {
    const amount = Number(entry?.cost ?? entry?.fare)
    return Number.isFinite(amount) && amount > 0 ? sum + amount : sum
  }, 0)
}
