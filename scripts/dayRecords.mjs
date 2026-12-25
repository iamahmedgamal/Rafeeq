// One travel day is described TWICE in the published index: once as buses.sets[day] / trains.sets[day], and once as
// meta.sets.busesByDate[day] / meta.sets.trainsByDate[day]. They are written by different passes, so they drifted:
// on 20 December 2026 trains.sets[day] had no `complete`, no `rows` and no `files`, carried a sha256 that matched no
// file on disk, and named its count `total` while the dated copy named it `rows`. An agent read the copy that had no
// `complete` and reported a defect that did not exist (main, 20 Dec 2026).
//
// The fix is not to delete a copy - both are read, the web from sets[day] and the native parser from the dated map -
// it is to make the two copies of a day one object: same keys, same values, produced by this builder on every write.
// Anything that writes a day record goes through canonicalDayRecord/syncDayCopies, and check-transport-snapshot
// refuses an index whose copies disagree.

// The exact key set of a day record. A record that is missing one of these is a failure, not a shorter record: a
// reader cannot tell "no rows" from "the writer forgot the field", which is how the missing `complete` happened.
// `rows` and `total` are both carried because the two reader families use different names for the same count, and
// they are written from one value so they cannot disagree. Each type keeps ONE list name: a bus day lists `origins`
// (operator + stop + file), a train day lists `files` (file + station names + sha256). Duplicating the list under the
// other name would double a 100-entry array inside the index for no reader.
export const DAY_KEYS = {
  bus: ['travelDate', 'fetchedAt', 'fetchedAtIso', 'fetchedFrom', 'fetchedTo', 'readStartedAt', 'readFinishedAt', 'complete', 'rows', 'total', 'origins'],
  train: ['travelDate', 'fetchedAt', 'fetchedAtIso', 'fetchedFrom', 'fetchedTo', 'readStartedAt', 'readFinishedAt', 'complete', 'rows', 'total', 'files'],
}

const LIST_KEY = { bus: 'origins', train: 'files' }
const SIDE = { bus: 'buses', train: 'trains' }
const DATED = { bus: 'busesByDate', train: 'trainsByDate' }

const str = value => (value == null ? '' : String(value))
const num = value => (Number.isFinite(Number(value)) ? Number(value) : 0)

/** A day record with every key of its type, every value normalised, and nothing else. */
export function canonicalDayRecord(type, day, source = {}) {
  const s = source && typeof source === 'object' ? source : {}
  const listKey = LIST_KEY[type]
  const list = Array.isArray(s[listKey]) ? s[listKey].map(entry => ({ ...entry })) : []
  // The count has two names in the wild and one meaning; a record that carries either is read, and both are written.
  const rows = s.rows != null ? num(s.rows) : num(s.total)
  const record = {
    travelDate: str(s.travelDate) || str(day),
    fetchedAt: str(s.fetchedAt),
    fetchedAtIso: str(s.fetchedAtIso),
    fetchedFrom: str(s.fetchedFrom),
    fetchedTo: str(s.fetchedTo),
    readStartedAt: str(s.readStartedAt),
    readFinishedAt: str(s.readFinishedAt),
    complete: s.complete === true,
    rows,
    total: rows,
  }
  record[listKey] = list
  // Key order is fixed by DAY_KEYS so the two copies serialise identically, not only compare equal.
  return Object.fromEntries(DAY_KEYS[type].map(key => [key, record[key]]))
}

/** The record a day should be built from, when the two copies hold different things. */
export function mergeDayCopies(type, a, b) {
  const listKey = LIST_KEY[type]
  const listOf = record => (record && Array.isArray(record[listKey]) ? record[listKey].length : 0)
  // The copy that carries the list is the richer one and wins; a copy that lost its list cannot rebuild it.
  const base = listOf(a) || !listOf(b) ? a || b : b
  const other = base === a ? b : a
  const merged = { ...(other || {}), ...(base || {}) }
  // Fill only what the winner left empty: a fact the other copy holds is still a fact.
  for (const [key, value] of Object.entries(other || {})) {
    const mine = merged[key]
    const empty = mine == null || mine === '' || (Array.isArray(mine) && !mine.length)
    if (empty && value != null && value !== '') merged[key] = value
  }
  return merged
}

/**
 * Make every day's two copies the same object, in place.
 *
 * The union of the days either copy holds is kept: a day that survives in only one copy is a day a reader of the
 * other copy cannot see, and that is the same defect in a different shape. Type totals are recomputed from the
 * records so the index cannot carry a sum that no longer matches its days.
 */
export function syncDayCopies(index) {
  if (!index || typeof index !== 'object') return index
  index.meta = index.meta || {}
  index.meta.sets = index.meta.sets || {}
  for (const type of ['bus', 'train']) {
    const side = SIDE[type]
    const datedKey = DATED[type]
    const block = index[side] && typeof index[side] === 'object' ? index[side] : (index[side] = {})
    const sets = block.sets && typeof block.sets === 'object' ? block.sets : {}
    const dated = index.meta.sets[datedKey] && typeof index.meta.sets[datedKey] === 'object' ? index.meta.sets[datedKey] : {}
    const days = [...new Set([...Object.keys(sets), ...Object.keys(dated)])].sort()
    const nextSets = {}
    const nextDated = {}
    for (const day of days) {
      const record = canonicalDayRecord(type, day, mergeDayCopies(type, sets[day], dated[day]))
      nextSets[day] = record
      nextDated[day] = canonicalDayRecord(type, day, record)
    }
    block.sets = nextSets
    index.meta.sets[datedKey] = nextDated
    if (Array.isArray(block.dates)) {
      const kept = block.dates.filter(day => nextSets[day])
      for (const day of Object.keys(nextSets)) if (!kept.includes(day)) kept.push(day)
      block.dates = kept.sort()
    }
    block.total = Object.values(nextSets).reduce((sum, record) => sum + num(record.rows), 0)
    // The HEADER follows the widest day, newest first on a tie. Recomputing a day's rows here without refreshing the
    // header is how the 22 December index came to name a 1,409-row day while the 21st held 1,412: the header was set
    // when the two days were level, and a later pass lowered one of them. A header written once and never re-derived is
    // a claim about the file that the file has moved away from.
    //
    // The scalar `meta.travelDateBuses` is NOT this field and does not follow it: it names the day the section opens
    // on, which is today when the index holds today, and refreshIndexNotes in transport-fetch.mjs is its one writer.
    // Until 22 December the scalar was copied from this header, and that is what made the section open on tomorrow.
    if (type === 'bus' && Object.keys(nextSets).length) {
      // The header names the BASELINE day when the index carries one: it is the day the flag is measured against, and
      // a header that names one day while the flag measures another is two sources of truth for one question
      // (25 Dec 2026, scripts/dayBaseline.mjs). Without a baseline yet, the widest day stands in, as before.
      const stored = index.meta?.busesBaseline?.day
      const widest = stored && nextSets[stored]
        ? [stored, num(nextSets[stored]?.rows)]
        : Object.entries(nextSets)
          .map(([day, record]) => [day, num(record.rows)])
          .sort((a, b) => (b[1] - a[1]) || String(b[0]).localeCompare(String(a[0])))[0]
      const own = nextSets[widest[0]] || {}
      index.meta.sets.buses = {
        travelDate: widest[0],
        fetchedAt: own.fetchedAt || '',
        fetchedFrom: own.fetchedFrom || '',
        fetchedTo: own.fetchedTo || '',
      }
    }
  }
  return index
}

/**
 * Every way the two copies of a day disagree. Empty means the index is sound.
 *
 * Reported per key, not per record: "the copies differ" sends someone to diff two objects by eye, and the answer
 * that matters is which field and which value.
 */
// A value shown in a failure has to be readable: a 100-entry origins array printed whole buries the one field that
// differs, and the message exists to point at that field.
const show = value => {
  if (Array.isArray(value)) return `[${value.length} ${value.length === 1 ? 'entry' : 'entries'}]`
  const text = JSON.stringify(value)
  return text && text.length > 80 ? `${text.slice(0, 77)}…` : String(text)
}

export function compareDayCopies(index) {
  const problems = []
  for (const type of ['bus', 'train']) {
    const sets = (index?.[SIDE[type]]?.sets) || {}
    const dated = (index?.meta?.sets?.[DATED[type]]) || {}
    const days = [...new Set([...Object.keys(sets), ...Object.keys(dated)])].sort()
    for (const day of days) {
      const a = sets[day]
      const b = dated[day]
      if (!a || !b) {
        problems.push(`${type} ${day}: only in ${a ? `${SIDE[type]}.sets` : `meta.sets.${DATED[type]}`}`)
        continue
      }
      const expected = DAY_KEYS[type]
      for (const key of expected) {
        if (!(key in a) || !(key in b)) {
          problems.push(`${type} ${day}.${key}: missing in ${key in a ? `meta.sets.${DATED[type]}` : `${SIDE[type]}.sets`}`)
        }
      }
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (!expected.includes(key)) problems.push(`${type} ${day}.${key}: not a key of a ${type} day record`)
      }
      for (const key of expected) {
        if (!(key in a) || !(key in b)) continue
        if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) {
          problems.push(`${type} ${day}.${key}: ${SIDE[type]}.sets=${show(a[key])} meta.sets.${DATED[type]}=${show(b[key])}`)
        }
      }
    }
  }
  return problems
}

// Which travel day a section opens on, and which day the bundle keeps when it can only afford one: today when the
// index holds today, the newest day it holds otherwise. This rule lived twice on 22 Dec 2026 - once in
// refreshIndexNotes and once in sync-bundle-transport's keepNewest - and the two copies drifted: the index named 22
// December for buses and 23 December for trains, and the bundle shipped tomorrow to someone who wanted today.
export const todayCairo = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

export function defaultTravelDay(days, today = todayCairo()) {
  const list = [...(days || [])].map(String).filter(Boolean).sort()
  if (!list.length) return ''
  return list.includes(today) ? today : list[list.length - 1]
}

// Which days the app bundle keeps when it can afford n of them: the newest day the index holds, plus today when the
// budget allows and the index holds today. Buses and trains use this one function, so the two kinds cannot ship
// different days.
//
// It used to be "today, then the newest of the rest", which with a budget of one kept today and dropped tomorrow: on
// 23 December 2026 the trains bundle carried the 23rd while the site served the 23rd and the 24th, and the APK would
// have shipped yesterday's trains the moment the clock passed midnight (Ahmed's review, 23 Dec 2026).
export function keepDays(days, n, today = todayCairo()) {
  const list = [...(days || [])].map(String).filter(Boolean).sort()
  if (!(n > 0)) return list
  const keep = new Set()
  if (list.length) keep.add(list[list.length - 1])
  if (n >= 2 && list.includes(today)) keep.add(today)
  for (const day of [...list].reverse()) {
    if (keep.size >= n) break
    keep.add(day)
  }
  return [...keep].sort()
}
