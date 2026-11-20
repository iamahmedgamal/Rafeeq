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

export function budgetPeriod(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date)
  if (!Number.isFinite(value.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Africa/Cairo',year:'numeric',month:'2-digit'}).formatToParts(value)
  return `${parts.find(part=>part.type==='year').value}-${parts.find(part=>part.type==='month').value}`
}

export function monthBudget(entries, trips, month) {
  const rows = (Array.isArray(entries)?entries:[]).filter(item=>typeof item?.date==='string'&&item.date.slice(0,7)===month)
  const incomes = rows.filter(item=>item.kind==='income')
  const expenses = rows.filter(item=>item.kind!=='income')
  const transit = (Array.isArray(trips)?trips:[]).filter(item=>item?.at&&budgetPeriod(item.at)===month)
  const transitTotal = sumTransitExpenses(transit)
  return { rows, spending:sumSmartExpenses(expenses)+transitTotal, income:sumSmartExpenses(incomes), transit:transitTotal }
}
