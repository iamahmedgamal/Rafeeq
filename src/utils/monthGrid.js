// The month grid a date picker draws. Pure so a test can hold it: which cells are blank, how many days a month
// has, and what the next or previous month is. The week starts on Saturday in Egypt.
export const monthKey = iso => String(iso || '').slice(0, 7)

export const shiftMonth = (key, delta) => {
  const [year, month] = String(key).split('-').map(Number)
  const at = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`
}

// Each cell is { iso, day } or null for the blanks before the first day of the month.
export const monthCells = key => {
  const [year, month] = String(key).split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const lead = (first.getUTCDay() + 1) % 7
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells = Array.from({ length: lead }, () => null)
  for (let day = 1; day <= days; day += 1) cells.push({ iso: `${key}-${String(day).padStart(2, '0')}`, day })
  return cells
}
