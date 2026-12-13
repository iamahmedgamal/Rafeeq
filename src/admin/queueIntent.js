// A queue row on the overview counts records on the server with a count query; the section it opens loads its own
// page of documents. The two numbers are allowed to differ - 21 waiting on the server, 0 loaded on the screen - but
// the reader was left holding both with nothing explaining it, and the row's number looked like it had evaporated.
// The intent is carried across the tab switch so the destination can name the count it was opened from.
const KEY = 'rfq_queue_intent'

export function markQueueIntent(intent) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...intent, at: Date.now() })) } catch {}
}

export function readQueueIntent(tab) {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const value = JSON.parse(raw)
    if (!value || value.tab !== tab) return null
    return value
  } catch { return null }
}

export function clearQueueIntent() {
  try { sessionStorage.removeItem(KEY) } catch {}
}
