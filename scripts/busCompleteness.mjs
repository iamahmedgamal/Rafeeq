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
/**
 * The stations that should be read on a day: the union of the lists each operator publishes as its own network.
 *
 * 27 December 2026 (main): «كامل» means every station the operator actually serves that day, not every station in the
 * old flat baseline. The baseline lists 123 station names while the real ceiling is 106-111, so measuring against it
 * made every day read short for ever - a false alarm that costs the flag its meaning. A station no operator lists is
 * `not_served`: not a gap, and not something the day can be asked for.
 */
export function servedStations(names = {}) {
  const served = new Set();
  for (const list of Object.values(names || {})) {
    for (const name of list || []) {
      const value = String(name || '').trim();
      if (value) served.add(value);
    }
  }
  return served;
}

/**
 * What a day is missing against the served list, and what it holds that nobody serves. Pure, so the number in the
 * morning report is the same number the flag was computed from.
 */
export function busDayGaps(set, names = {}) {
  const served = servedStations(names);
  const held = new Set((set?.origins || []).map((origin) => String(origin?.origin || origin?.name || origin?.originAr || '')).filter(Boolean));
  const missing = [...served].filter((name) => !held.has(name)).sort();
  const notServed = served.size ? [...held].filter((name) => !served.has(name)).sort() : [];
  return { served: served.size, held: held.size, missing, notServed };
}

export function busCompletenessProblems(sets = {}, { require = false, baseline = null, requireDay = '' } = {}) {
  if (!require) return []
  const entries = Object.entries(sets || {})
  if (!entries.length) return []
  const keyOf = origin => `${origin?.operator || ''}|${origin?.origin || ''}`
  const nameOf = key => key.split('|').slice(1).join('|')
  // Measured against the stored baseline when there is one. "The widest day in the window" is the yardstick that
  // moved on 25 Dec 2026 and let a 670-row day pass as whole: the message has to name the same reference the flag was
  // computed from, or the morning report and the flag disagree (scripts/dayBaseline.mjs).
  const reference = baseline && Number(baseline.rows) > 0
    ? { rows: Number(baseline.rows), origins: Number(baseline.assets) || 0, day: baseline.day || 'the baseline day', set: null, names: Array.isArray(baseline.origins) ? baseline.origins : [] }
    : (() => {
        const widest = entries.reduce((best, entry) => ((Number(entry[1]?.total) || 0) > (Number(best[1]?.total) || 0) ? entry : best), entries[0])
        return { rows: Number(widest[1]?.total) || 0, origins: (widest[1]?.origins || []).length, day: widest[0], set: widest[1] }
      })()
  // The names to check against: the baseline's own list when it carries one, otherwise the widest day's origins.
  const widestOrigins = new Set(((reference.set?.origins) || []).map(keyOf))
  const referenceNames = reference.names || [...widestOrigins].map(nameOf)
  const widestRows = reference.rows
  const out = []
  // 25 Dec 2026 (main): only the day this run read can fail it. An older short day that is still in the window is a
  // warning with an issue already open for it - a run that goes red every night on a fixed, known cause teaches people
  // to ignore red, and that is worse than the red itself.
  const warnOnly = date => Boolean(requireDay) && date !== requireDay
  for (const [date, set] of entries) {
    if (typeof set?.complete !== 'boolean') { out.push(`the bus set for ${date} does not say whether it is complete`); continue }
    if (set.complete === true) continue
    const held = new Set((set?.origins || []).map(keyOf))
    const heldNames = new Set((set?.origins || []).map(o => String(o?.origin || o?.name || o?.originAr || '')).filter(Boolean))
    const missing = referenceNames.filter(name => !heldNames.has(name))
    const againstOrigins = reference.set ? `${widestOrigins.size} on ${reference.day}` : `${reference.origins} origins on ${reference.day}`
    const rows = Number(set?.total) || 0
    out.push(`${warnOnly(date) ? 'WARNING ' : ''}the bus set for ${date} is short: ${rows} rows over ${held.size} origins against ${widestRows} rows over ${againstOrigins}; ${missing.length} origin(s) did not come back${missing.length ? `: ${missing.join(', ')}` : ''}`)
  }
  return out
}

