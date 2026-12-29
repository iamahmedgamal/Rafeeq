// The reference a day's completeness is measured against, kept OUTSIDE the days being judged.
//
// 25 December 2026: the flag was computed against "the widest day in the index". The index carries a two-day window,
// so when 24 December (1,424 rows over 100 origins) left the window, the widest day became 25 December (670 rows over
// 89), and 670 >= 90% of 670 turned the flag to complete - the data never moved, the yardstick did. A reader then saw
// a 670-row day presented as whole, and the "still short" line disappeared.
//
// The reference is now a stored baseline (`meta.busesBaseline` / `meta.trainsBaseline`): rows and assets. A day is
// complete when it clears 90% of the baseline's rows AND holds at least the baseline's assets (origins for the buses,
// files for the trains). The baseline advances only when a day passes every condition, so a short day can never lower
// it. With no baseline yet, the widest day in the window stands in, marked `provisional: true`, and the first real
// complete day replaces it.
export const COMPLETE_SHARE = 0.9

export const BASELINE_KEY = { buses: 'busesBaseline', trains: 'trainsBaseline' }

// The floor the bus side falls back to when the index carries neither a baseline NOR a network: the size of the
// SELLABLE STATION NETWORK, not the widest day ever read. Every reader now writes the network it counted from the
// operator's own station list (meta.busesNetwork), so this number is the last resort, not the reference. 25 Dec 2026 (main, from the operators' own sources): Go Bus publishes 57
// stations, Super Jet 56, High Jet 7 and Blue Bus 3 - 123 in all - while the best day the index ever held was 100
// origins. A baseline seeded from a day would therefore be a sample, and every day under it would read incomplete for
// ever. A stored baseline replaces this on the next write.
export const BUS_ASSETS_FLOOR = 123

export function baselineOf(index, kind) {
  const stored = index?.meta?.[BASELINE_KEY[kind]]
  if (!stored || !(Number(stored.rows) > 0)) return null
  // A baseline is a REFERENCE FOR THE RULE THAT WROTE IT. 25 Dec 2026: the index carried a baseline seeded under the
  // old "widest day" rule (89 assets); the new rule read it back and passed both days as complete, because the floor
  // became that old baseline's own count instead of the operators' networks. The stored baseline is ignored when the
  // index publishes a network and the baseline carries no per-operator detail - i.e. it was written by a rule that
  // did not know about operators. Dropping the stale baseline (done that day) is the migration; this guard is what
  // stops the next one from being seeded and trusted in the same breath.
  if (kind === 'buses' && index?.meta?.busesNetwork?.operators && !stored.operators) return null
  return stored
}

export function setBaseline(index, kind, baseline) {
  if (!baseline) return index
  index.meta = index.meta || {}
  // A baseline is seeded from the first day that has none, and that day cannot then be judged against it: the list is
  // the day's own origins, so "every origin in the baseline came back" is true by construction (main, 29 Dec 2026: a
  // fixture with no baseline turned every day complete and the writer refused it). The day it came from is written
  // beside it, and the core test ignores a baseline that was seeded from the day being judged.
  const previous = index.meta[BASELINE_KEY[kind]]
  const seededFrom = baseline.seededFrom || (previous && previous.seededFrom) || null
  index.meta[BASELINE_KEY[kind]] = seededFrom ? { ...baseline, seededFrom } : baseline
  return index
}

/** Record which day seeded the baseline, once, at the moment it is first written. */
export function markBaselineSeed(index, kind, day) {
  const stored = index?.meta?.[BASELINE_KEY[kind]]
  if (!stored || stored.seededFrom || !day) return index
  index.meta[BASELINE_KEY[kind]] = { ...stored, seededFrom: String(day) }
  return index
}

// The buses count origins, the trains count files. Both are "assets": the parts of a day that a partial read loses
// one by one, and that a row count alone can miss (a day can hold its rows and be missing a company).
export function assetsOf(set) {
  const list = Array.isArray(set?.origins) ? set.origins : Array.isArray(set?.files) ? set.files : []
  // A row carried over from an earlier read is not an asset of this day: it was read for another date and kept because
  // the operator did not answer for this one (main, 25 Dec 2026). Counting it would let a day we read half of call
  // itself whole.
  const carried = new Set(set?.carried || [])
  return list.filter(entry => !carried.has(entry?.origin || entry?.name)).length
}

export function rowsOf(set, rowsKey = 'total') {
  return Number(set?.[rowsKey]) || 0
}

/**
 * What a day is made of, as names and counts rather than one number.
 *
 * `assets` alone said how many origins a day held and nothing about which ones, so the morning message could only
 * print a count and an operator whose own answer says it runs nothing that day could not be told apart from a missing
 * one (25 Dec 2026). The list is what both of those need.
 */
export function assetsDetailOf(set) {
  const list = Array.isArray(set?.origins) ? set.origins : Array.isArray(set?.files) ? set.files : []
  const origins = list.map(o => String(o?.origin || o?.name || o?.originAr || '')).filter(Boolean)
  const operators = {}
  for (const o of list) {
    const name = String(o?.operator || '')
    if (name) operators[name] = (operators[name] || 0) + 1
  }
  return { assets: list.length, origins, operators }
}

export function baselineFromWindow(days, rowsKey = 'total', { minAssets = 0 } = {}) {
  let best = null
  for (const [day, set] of Object.entries(days || {})) {
    const rows = rowsOf(set, rowsKey)
    const detail = assetsDetailOf(set)
    if (!best || rows > best.rows || (rows === best.rows && detail.assets > best.assets)) best = { rows, day, ...detail }
  }
  return best && best.rows > 0 ? { ...best, assets: Math.max(best.assets, minAssets), provisional: true } : null
}

/**
 * Set `complete` on every day and return the baseline to store.
 *
 * `covered` is the per-day condition that rows and assets cannot express (every expected operator present on the bus
 * days). `baseline` is the stored one, if the index already has it.
 */
export function markDaysComplete({ days, baseline = null, rowsKey = 'total', covered = () => true, minAssets = 0, assetsFloor = (reference) => Number(reference.assets) || 0 }) {
  const reference = baseline && Number(baseline.rows) > 0 ? baseline : baselineFromWindow(days, rowsKey, { minAssets })
  const entries = Object.entries(days || {}).filter(([, set]) => set && typeof set === 'object')
  // Two passes, on purpose. First the reference moves to the best day in this index; then every day is judged against
  // where it ended up. One pass would judge the older days against the reference it started with, and a day that a
  // newly arrived wider day turned into a sample would keep saying complete - the flag has to be recomputed for every
  // day, not only for the one being written (the 22 Dec index named a 1,409-row day while the 21st held 1,412).
  let advanced = reference
  for (const [day, set] of entries) {
    const rows = rowsOf(set, rowsKey)
    const assets = assetsOf(set)
    const passes = !!reference && covered(set, day) && rows >= reference.rows * COMPLETE_SHARE && assets >= (reference ? assetsFloor(reference) : 0)
    const wider = !advanced || rows > advanced.rows || (rows === advanced.rows && assets > advanced.assets)
    if (passes && (wider || advanced.provisional)) {
      advanced = {
        rows: Math.max(rows, Number(advanced?.rows) || 0),
        ...assetsDetailOf(set),
        day,
        provisional: false,
      }
    } else if (advanced?.provisional && wider) {
      // Until a real complete day confirms the reference, it follows the widest day seen - that is what "the widest
      // day so far" means, and freezing it on the first day of a fresh index would name the wrong day for weeks.
      advanced = { rows, ...assetsDetailOf(set), day, provisional: true }
    }
  }
  const floor = advanced ? assetsFloor(advanced) : 0
  for (const [day, set] of entries) {
    const rows = rowsOf(set, rowsKey)
    const assets = assetsOf(set)
    set.complete = !!advanced && covered(set, day) && rows >= advanced.rows * COMPLETE_SHARE && assets >= floor
  }
  // A reference that names a day this rule now calls incomplete is not a confirmed reference: it was seeded under a
  // rule that did not see what this one sees (25 Dec 2026: busesBaseline named 26 December with provisional:false while
  // that same day read complete:false). It stays the reference - it is still the widest day the index has - but it says
  // so, instead of passing for a day that confirmed it.
  const named = advanced && advanced.day ? days?.[advanced.day] : null
  if (advanced && named && named.complete !== true) advanced = { ...advanced, provisional: true }
  return { baseline: advanced }
}
