// The trip expense log lives in localStorage, so it needs a ceiling or it grows for as long as the phone lives.
// Trimming is only safe if the money survives it: whatever leaves the list is added to an archived total, so the
// number on screen stays the whole history while the rows on screen stay the recent ones.
export const TRIP_LOG_LIMIT = 500

export function appendTripLog(logs, entry, limit = TRIP_LOG_LIMIT) {
  const list = [entry, ...(Array.isArray(logs) ? logs : [])]
  if (list.length <= limit) return { logs: list, dropped: [] }
  return { logs: list.slice(0, limit), dropped: list.slice(limit) }
}

export function tripLogTotal(logs, archived) {
  const rows = (Array.isArray(logs) ? logs : []).reduce((sum, row) => sum + (Number(row?.cost) || 0), 0)
  return Number((rows + (Number(archived?.cost) || 0)).toFixed(2))
}

export function tripLogCount(logs, archived) {
  return (Array.isArray(logs) ? logs.length : 0) + (Number(archived?.count) || 0)
}
