// Whether a bus day is whole, and what to say when it is not.
//
// Its own module because the check script runs its whole gate on import: a test that imported the helper from there
// would check the working tree and, on a broken tree, exit the test process.
//
// The train side has checked this since the beginning; the bus side never did, so a day that declared itself short
// walked straight through the gate and a green run is what kept it invisible (24 December 2026: the 25th published
// complete:false, 532 rows over 67 origins against 1,424 rows over 100). A boolean on its own is not a useful red
// either: the message names the day, the row and origin counts, and the origins that did not come back, so the morning
// after it says what to re-read instead of the word "incomplete".
export function busCompletenessProblems(sets = {}, { require = false } = {}) {
  if (!require) return []
  const entries = Object.entries(sets || {})
  if (!entries.length) return []
  const keyOf = origin => `${origin?.operator || ''}|${origin?.origin || ''}`
  const nameOf = key => key.split('|').slice(1).join('|')
  const widest = entries.reduce((best, entry) => ((Number(entry[1]?.total) || 0) > (Number(best[1]?.total) || 0) ? entry : best), entries[0])
  const widestOrigins = new Set((widest[1]?.origins || []).map(keyOf))
  const widestRows = Number(widest[1]?.total) || 0
  const out = []
  for (const [date, set] of entries) {
    if (typeof set?.complete !== 'boolean') { out.push(`the bus set for ${date} does not say whether it is complete`); continue }
    if (set.complete === true) continue
    const held = new Set((set?.origins || []).map(keyOf))
    const missing = [...widestOrigins].filter(key => !held.has(key)).map(nameOf)
    const rows = Number(set?.total) || 0
    out.push(`the bus set for ${date} is short: ${rows} rows over ${held.size} origins against ${widestRows} rows over ${widestOrigins.size} on ${widest[0]}; ${missing.length} origin(s) did not come back${missing.length ? `: ${missing.join(', ')}` : ''}`)
  }
  return out
}

