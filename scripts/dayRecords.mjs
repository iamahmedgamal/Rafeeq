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
  bus: ['travelDate', 'fetchedAt', 'fetchedAtIso', 'fetchedFrom', 'fetchedTo', 'readStartedAt', 'readFinishedAt', 'assembledAt', 'complete', 'rows', 'total', 'origins'],
  train: ['travelDate', 'fetchedAt', 'fetchedAtIso', 'fetchedFrom', 'fetchedTo', 'readStartedAt', 'readFinishedAt', 'assembledAt', 'complete', 'rows', 'total', 'files'],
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
    // When the day was put together into the tree, which is NOT when it was read. 28 Dec 2026: the day was assembled
    // by hand from a checkpoint and the assembly moment was written over `fetchedAt`, so the day advertised itself a
    // day newer than most of its rows. The two facts are separate fields now, and only the read window is shown.
    assembledAt: str(s.assembledAt),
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
    if (type === 'bus') syncBusOpeningHeader(index)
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

// Header and scalar describe the same opening day; completeness keeps its separate baseline.
// Only the held set's own read date is used; missing data is empty, never another day's timestamp.
// The header shape for a day that is held: travelDate plus that day's own read dates, and never this run's. Built here
// so the write path (syncBusOpeningHeader) and the open-day re-point (alignOpeningHeaders) cannot say the same field
// two different ways - they differed in the fetchedAt fallback until 26 Dec 2026.
export function openingHeader(day, own = {}) {
  return {
    travelDate: day,
    fetchedAt: own.fetchedAt || '',
    fetchedFrom: own.fetchedFrom || '',
    fetchedTo: own.fetchedTo || '',
  }
}

// A day's read window is MEASURED from the sources map, never stamped by whoever assembled the day. Each operator's
// mark carries the instant it actually answered for that day; the oldest and the newest of those instants are the whole
// truth about the day's age. 28 Dec 2026: a day assembled by hand from a checkpoint carried readStartedAt 27 Dec while
// 566 of its rows had been read on the 28th, and meta.readStartedAt was null because the run-end step never ran.
export function dayReadWindow(index, day) {
  const marks = Object.values((index?.meta?.sources || {})[day] || {})
    .map(mark => str(mark && mark.at))
    .filter(at => Number.isFinite(Date.parse(at)))
    .sort()
  if (!marks.length) return null
  return { oldest: marks[0], newest: marks[marks.length - 1], marks }
}

// The day an instant belongs to is Cairo's, because the rows are dated that way: a read that starts at 01:46 in Cairo is
// 23:46 of the day before in UTC, and cutting the UTC text dated the set a day older than every row inside it.
export const readDayOf = instant => new Date(instant).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

// The window a day record should carry, written from the sources. `fetchedAt` is the day of the OLDEST read, because a
// reader asking "how old is this price" is asking about the oldest row on the screen, not about the newest.
export function applyDayReadWindow(index, day, { assembledAt = '' } = {}) {
  const win = dayReadWindow(index, day)
  const set = index?.buses?.sets?.[day]
  if (!win || !set) return null
  // `at` on a source mark is when that operator's read STARTED; the finish of the run is the day's own readFinishedAt.
  // Taking the newest of the two is the only way to keep a measured finish: deriving the window from the starts alone
  // collapsed 28 December to a single instant, which the snapshot check refuses as a copied timestamp.
  const previousFinish = Number.isFinite(Date.parse(str(set.readFinishedAt))) ? str(set.readFinishedAt) : ''
  const newest = previousFinish && previousFinish > win.newest ? previousFinish : win.newest
  set.readStartedAt = win.oldest
  set.readFinishedAt = newest
  set.fetchedAt = readDayOf(win.oldest)
  set.fetchedFrom = readDayOf(win.oldest)
  set.fetchedTo = readDayOf(newest)
  if (assembledAt) set.assembledAt = assembledAt
  return { ...win, newest }
}

// Every bus day at once, then the two index-level stamps that are read from them, then both copies of each day.
export function refreshIndexReadWindows(index, options = {}) {
  const windows = {}
  for (const day of Object.keys(index?.buses?.sets || {})) {
    const win = applyDayReadWindow(index, day, options)
    if (win) windows[day] = win
  }
  const meta = (index.meta = index.meta || {})
  const oldest = Object.values(windows).map(w => w.oldest).sort()
  const newest = Object.values(windows).map(w => w.newest).sort()
  if (oldest.length) {
    meta.readStartedAt = oldest[0]
    // The index's own finish is the newest read in the file, trains included: on 31 Dec 2026 the bus read outlived the
    // train read, but a trains-only morning ends the other way round.
    const trains = Object.values(meta.sets?.trainsByDate || {}).map(set => Date.parse(str(set?.readFinishedAt))).filter(Number.isFinite)
    meta.readFinishedAt = new Date(Math.max(Date.parse(newest[newest.length - 1]), ...trains)).toISOString()
  }
  syncDayCopies(index)
  syncBusOpeningHeader(index)
  return windows
}

export function syncBusOpeningHeader(index, today = todayCairo()) {
  const meta = index.meta = index.meta || {}
  const sets = meta.sets = meta.sets || {}
  const held = index.buses?.sets || {}
  const day = defaultTravelDay(Object.keys(held).filter(key => held[key]), today)
  const own = held[day] || {}
  sets.buses = openingHeader(day, own)
  meta.travelDateBuses = day
  meta.fetchedAtBuses = sets.buses.fetchedAt
  return day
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
