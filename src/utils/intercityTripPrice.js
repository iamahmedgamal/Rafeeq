// A trip price is not a fare. A fare is a tariff the operator publishes for a line; a trip price is what one
// departure on one day costs, read from the operator's own booking search. The two never share a field, and a
// trip price carries the day it is for, because a price for a train of departures is meaningless without it.
//
// A trip price also dies with its day: once the travel date has passed, the number describes a bus that has
// already left, so the block is not rendered at all. Nothing is printed in its place: no dash, no zero, no
// «غير متاح». A missing block is the honest state.

const text = value => String(value ?? '').trim()

// The user's own calendar day, the one the screen shows, not a UTC day.
export function cairoToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function tripPricesFor(row, prices, today = cairoToday()) {
  const entry = prices && row ? prices[row.id] : null
  if (!entry || !Array.isArray(entry.trips) || !entry.trips.length) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text(entry.travelDate))) return null
  if (text(entry.travelDate) < today) return null
  return entry
}
