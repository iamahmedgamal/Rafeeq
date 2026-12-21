// How many questions the assistant could not file, from the usage log the screen already loads.
//
// A filing that Firestore refuses is recorded in the usage log with its own reason (server/_suggestionFiling.js). A log
// entry nobody counts is the same as no entry, so this is the number the «المساعد الذكي» screen shows: it turns a silent
// failure into something a person can see and act on (owner, 21 Dec 2026).
//
// The count is over the rows actually loaded, so it says so: a page of the log is not the whole log.
export const FILING_FAILURE_REASON = 'suggestion_write_failed'
export const FILING_WINDOW_MS = 24 * 60 * 60 * 1000

export function filingFailures(logs, now = Date.now(), windowMs = FILING_WINDOW_MS) {
  if (!Array.isArray(logs)) return { count: null, lastAt: '', windowMs }
  let count = 0
  let lastAt = ''
  for (const row of logs) {
    if (!row || row.reason !== FILING_FAILURE_REASON) continue
    const at = Date.parse(row.ts || '')
    if (!Number.isFinite(at)) continue
    if (now - at > windowMs) continue
    count += 1
    if (!lastAt || at > Date.parse(lastAt)) lastAt = new Date(at).toISOString()
  }
  return { count, lastAt, windowMs }
}
