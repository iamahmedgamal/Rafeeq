// Which dates a transport price section is allowed to claim.
// transportPrices.index.json carries one scalar travelDate/fetchedAt pair plus a per-set pair.
// The scalar pair is the BUS values only: meta.dateScope says the 19,876 train rows are dated
// 2026-12-19 and must never be labelled with the bus date. This module is the one place that
// decides, so a component cannot reach for the scalar and get away with it.
//
// A set's read date is a range when its rows were read on more than one day. Printing one day for a
// set read across two is its own small lie, so fetchedFrom/fetchedTo come from the rows themselves
// and readRange says whether the set is single-dated.
const str = v => (v == null ? '' : String(v))
const pair = s => ({
  travelDate: str(s && s.travelDate),
  fetchedAt: str(s && s.fetchedAt),
  fetchedFrom: str(s && s.fetchedFrom),
  fetchedTo: str(s && s.fetchedTo),
  // The moment the read started and the moment it finished, in the reader's own time zone. `fetchedAt` is a date and
  // cannot answer "when did we see this": the 21 December set shipped with the travel date as its fetch time, a day
  // that had not happened yet.
  readStartedAt: str(s && s.readStartedAt),
  readFinishedAt: str(s && s.readFinishedAt)
})
const same = (a, b) => a.travelDate === b.travelDate && a.fetchedAt === b.fetchedAt

// Today in Cairo: the day the person opening the app is standing in. The default day is chosen against it, because a
// traveller opening the app today is looking for today first.
const todayCairo = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

// What a day's numbers are: complete, or short. Whether it is TODAY is a second, separate fact.
//   complete - a whole day, read as wide as the widest day held.
//   partial  - a read that came back short. It is called short on the day itself too: the two words answer different
//              questions, and both can be true at once - «النهاردة» says which day this is, «ناقصة» says how much of
//              it we have. This used to be one three-valued state where a short TODAY was called 'running', so on
//              25 Dec 2026 the word «ناقصة» would have disappeared at midnight from a day read at 532 bus rows
//              against about 1,400, with 33 Go Bus boarding points never read, and the screen would have explained
//              that shortfall as departures leaving (Ahmed, 24 Dec 2026).
// A whole day that is today keeps the one honest sentence about numbers moving: its rows really do fall as
// departures leave (measured on ENR, 20 Dec 2026: 37 trips today against 128 tomorrow on the same four pairs). That
// sentence is about departures, so it may only appear on a day that was read whole.
const dayState = day => (day.complete ? 'complete' : 'partial')
const dayIsToday = (day, today) => Boolean(today) && day.date === today

// When a refresh is late enough to say so.
//
// The rule used to be "the newest day in the file is older than today", which is a false alarm every single night: at
// 00:05 the newest day is still yesterday's, because the read that writes today's starts at 02:35 Cairo and lands
// around 04:00. Every person opening the app after midnight was told the update had stopped while it was working
// exactly as designed (28 Dec 2026).
//
// So the question is not "which date does the newest day carry" but "has the read that should have happened,
// happened". The nightly read is expected at 02:35 Cairo; a read is late when that moment has passed, the newest
// finished read is older than it, and the grace window has run out on top of it - the read itself takes about ninety
// minutes, so three hours covers a slow night without hiding a stopped one.
export const EXPECTED_READ_CAIRO = { hour: 2, minute: 35 }
export const REFRESH_GRACE_HOURS = 3

// The UTC instant of a Cairo wall-clock time, DST included. Intl gives the offset at an instant; the second pass
// settles the hour either side of a DST edge.
const cairoOffsetMinutes = (date) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(date).map(p => [p.type, p.value]))
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day),
    Number(parts.hour) % 24, Number(parts.minute), Number(parts.second))
  return (asUtc - date.getTime()) / 60000
}
const cairoWallClock = (day, { hour, minute }) => {
  const guess = Date.parse(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`)
  if (!Number.isFinite(guess)) return NaN
  const first = guess - cairoOffsetMinutes(new Date(guess)) * 60000
  return first - (cairoOffsetMinutes(new Date(first)) - cairoOffsetMinutes(new Date(guess))) * 60000
}
const cairoDayOf = (instant) => new Date(instant).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const dayBefore = (day) => new Date(Date.parse(`${day}T12:00:00Z`) - 86400000).toISOString().slice(0, 10)

// The read that is due right now: today's 02:35 Cairo if it has passed, otherwise yesterday's.
const dueRead = (now, expected = EXPECTED_READ_CAIRO) => {
  const today = cairoWallClock(cairoDayOf(now), expected)
  if (Number.isFinite(today) && today <= now) return today
  return cairoWallClock(dayBefore(cairoDayOf(now)), expected)
}

/**
 * Is the refresh stopped? True only when the read that was due has not landed and its grace window is spent.
 *
 * `lastRunAt` is the index's `meta.readFinishedAt`. A caller with no read time at all still gets the old date rule,
 * which is the weaker one: it cannot tell "late tonight" from "stopped last week".
 */
export const refreshStopped = (dates, options = {}) => {
  const opts = typeof options === 'string' ? { today: options } : (options || {})
  const now = Number(opts.now) || Date.now()
  const stamp = Date.parse(str(opts.lastRunAt))
  if (Number.isFinite(stamp)) {
    const graceHours = Number.isFinite(Number(opts.graceHours)) ? Number(opts.graceHours) : REFRESH_GRACE_HOURS
    const due = dueRead(now)
    if (!Number.isFinite(due)) return false
    const graceOver = now > due + graceHours * 3600000
    return graceOver && stamp < due
  }
  const today = str(opts.today) || todayCairo()
  const newest = (dates || []).map(str).filter(Boolean).sort().at(-1) || ''
  return !newest || newest < today
}

/** The index's own answer: a refresh is stopped when the read that was due has not landed and its grace is spent. */
export const indexRefreshStopped = (index, now = Date.now()) =>
  refreshStopped(index?.buses?.dates || [], { lastRunAt: index?.meta?.readFinishedAt || '', now })

// The bus side is not one set any more: it is one set per travel date, and the picker chooses the
// date before the origin. This reads them in the index's own order and never invents a set.
export function busSets (index) {
  const b = (index && index.buses) || {}
  const dates = Array.isArray(b.dates) ? b.dates : []
  const sets = b.sets || {}
  return dates
    .filter(d => sets[d] && sets[d].travelDate)
    .map(d => ({ ...pair(sets[d]), date: d, total: Number(sets[d].total) || 0, complete: sets[d].complete === true }))
}

// The trains, one set per travel day. A set read on its own day comes back with about half the rows of one read a
// day early, so a set is either complete or it is not, and the flag travels with it from the index.
export function trainSets (index) {
  const sets = (index && index.meta && index.meta.sets && index.meta.sets.trainsByDate) || {}
  return Object.entries(sets)
    .filter(([, set]) => set && set.travelDate)
    .map(([date, set]) => ({
      ...pair(set),
      date,
      rows: Number(set.rows) || 0,
      complete: set.complete === true,
      files: Array.isArray(set.files) ? set.files : []
    }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

// The day a section opens on: TODAY when today's own set is complete, otherwise the newest COMPLETE set. Never a
// partial one, and never "yesterday" by habit - a partial day is still readable, but it has to be picked on purpose
// and it says so on the screen.
//
// Today comes first because "newest complete" alone opened on tomorrow whenever tomorrow had already been read: on
// 20 Dec 2026 the picker opened on 21 Dec, so the person standing in the 20th saw a day they were not in and the
// 20th showed nothing (Ahmed, 20 Dec 2026).
export function defaultTrainSet (sets, today = todayCairo()) {
  const todaySet = sets.find(set => set.date === today)
  if (todaySet) return todaySet
  const complete = sets.filter(set => set.complete)
  const pool = complete.length ? complete : sets
  return pool.length ? pool[pool.length - 1] : null
}

// The day a section opens on, decided at READ time from the sets the file holds - never from a stored scalar that a
// job has to move at midnight. The rule, in order:
//   1. today, when the file holds today: the person opening the app at 00:01 is standing in today, and today's set is
//      already in the file because last night's read wrote it as "tomorrow";
//   2. the nearest complete day after today, when today is missing but a later day has been read;
//   3. the newest complete day held, when nothing at or after today is complete;
//   4. the newest day held, whatever its state.
// Tomorrow is never opened by habit: on 20 Dec 2026 the picker opened on the 21st while the person was standing in the
// 20th, and the day they were in showed nothing (Ahmed's ruling: the default is today).
// How old the newest read in the file is, in hours, and whether that is old enough to say so on the screen. The index
// carries meta.readFinishedAt (written by refreshIndexNotes from the sets themselves). Twenty-six hours is one missed
// nightly read plus slack: the read starts at 00:35Z (02:35 Cairo) and takes about ninety minutes, so a healthy file is never more
// than about a day old, and a second missed night is not something to present as current.
export const STALE_READ_HOURS = 26

export function readAgeHours (index, now = Date.now()) {
  const stamp = Date.parse(String(index?.meta?.readFinishedAt || ''))
  if (!Number.isFinite(stamp)) return null
  const hours = (now - stamp) / 3600000
  return Number.isFinite(hours) ? hours : null
}

// The warning on the screen: the newest read in the file is more than 26 hours old, one missed nightly read plus slack
// (23 Dec 2026). It keys on the read's own timestamp and never on the calendar, so a file whose newest day is
// yesterday's - the normal state between midnight and 04:00 - is not called stale. Measured 28 Dec 2026 23:26 Cairo:
// readFinishedAt 2026-12-28T08:21:41Z, 13.1 hours old, not stale.
export function readIsStale (index, now = Date.now()) {
  const hours = readAgeHours(index, now)
  return hours !== null && hours > STALE_READ_HOURS
}

export function openDayFor (days, today = todayCairo()) {
  const list = (days || []).filter(day => day && day.date)
  if (!list.length) return null
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
  const sorted = [...list].sort(byDate)
  // Today first, and only today. At 00:01 that is the day the person is standing in, because last night's read wrote
  // it as "tomorrow" - so the section opens correctly with no job moving anything at midnight.
  const todaySet = sorted.find(day => day.date === today)
  if (todaySet) return todaySet
  // Today is not held: the nearest whole day after it, so a file that is missing today but already carries tomorrow
  // opens on tomorrow rather than on a day that has passed.
  const after = sorted.filter(day => day.date > today)
  const afterComplete = after.filter(day => day.complete)
  if (afterComplete.length) return afterComplete[0]
  if (after.length) return after[0]
  // Nothing at or after today: the newest whole day, and failing that the newest day held. A past day that is short
  // is a read that came back thin, and it must not be chosen over a whole one.
  const complete = sorted.filter(day => day.complete)
  return (complete.length ? complete : sorted)[(complete.length ? complete : sorted).length - 1]
}

export function priceSets (index, today = todayCairo()) {
  const meta = (index && index.meta) || {}
  const sets = meta.sets || {}
  const dated = busSets(index).map(day => ({ ...day, state: dayState(day), today: dayIsToday(day, today) }))
  // The default bus set is the newest travel date the index holds, not the first in the list:
  // a screen that opens on the oldest day we still keep shows the stalest price it has.
  // The scalar pair IS the newest bus set's pair.
  // The default bus day is the newest COMPLETE one: a day read in its own day comes back as a sample, and opening on
  // it would show a thin network as if it were the whole one. With no complete day at all, the newest is the answer and
  // the screen says it is partial.
  // Today first, for the same reason as the trains: the newest complete day is tomorrow when tomorrow has been read.
  // Today opens the section whether it is whole or not: it is the day the person is standing in, and the line under
  // the picker says the numbers move. A day that has passed still has to be whole to be chosen over it. The rule lives
  // in openDayFor so the day is decided from the file every time the screen is read, not by a job at midnight.
  const newest = openDayFor(dated, today)
  // No sets at all: the screen makes no date claim. A stored scalar used to stand in here, and it could only name the
  // right day if some job moved it first - which is the dependency this replaced (23 Dec 2026).
  const buses = newest
    ? { travelDate: newest.travelDate, fetchedAt: newest.fetchedAt, fetchedFrom: newest.fetchedFrom, fetchedTo: newest.fetchedTo, readStartedAt: newest.readStartedAt, readFinishedAt: newest.readFinishedAt, complete: newest.complete, state: newest.state, today: newest.today, date: newest.date }
    : pair(sets.buses).travelDate
      ? pair(sets.buses)
      : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  // Trains are one set per travel day too. The default is the newest complete set: a day read on the day itself holds
  // about half the rows, and opening on it would show a partial day as if it were the whole one.
  const trainDated = trainSets(index).map(day => ({ ...day, state: dayState(day), today: dayIsToday(day, today) }))
  const trainPick = openDayFor(trainDated, today)
  // Trains never fall back to a stored scalar either. An empty pair means "not dated", and the component then makes no
  // date claim rather than an untrue one.
  const trains = trainPick
    ? { travelDate: trainPick.travelDate, fetchedAt: trainPick.fetchedAt, fetchedFrom: trainPick.fetchedFrom, fetchedTo: trainPick.fetchedTo, readStartedAt: trainPick.readStartedAt, readFinishedAt: trainPick.readFinishedAt, complete: trainPick.complete, state: trainPick.state, today: trainPick.today, files: trainPick.files, date: trainPick.date }
    : pair(sets.trains).travelDate
      ? pair(sets.trains)
      : { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }
  return { buses, trains, disagree: !same(buses, trains), busesDates: dated, trainsDates: trainDated }
}

// travelDate picks one of the bus sets. Without it the newest set is the answer, so every existing
// caller keeps working; a date the index does not carry is ignored rather than rendered as blank.
export function priceDatesFor (index, kind, travelDate) {
  const sets = priceSets(index)
  const picked = kind === 'train'
    ? (sets.trainsDates || []).find(x => x.date === travelDate) || null
    : sets.busesDates.find(x => x.date === travelDate)
  const own = kind === 'train' ? (picked || sets.trains) : (picked || sets.buses)
  // The warning is about the two days ON THE SCREEN, not about the two defaults. On 22 December the default pair was
  // 22/22 (agreeing) while the picker offered the 23rd, so choosing the 23rd showed 23's buses beside 22's trains and
  // the line said nothing: it was computed from the defaults. Compared here against the day actually shown.
  const other = kind === 'train' ? sets.buses : sets.trains
  const ownDay = str(own?.travelDate)
  const otherDay = str(other?.travelDate)
  const disagree = Boolean(ownDay && otherDay && ownDay !== otherDay)
  return {
    ...own,
    kind: kind === 'train' ? 'train' : 'bus',
    disagree,
    buses: sets.buses,
    trains: sets.trains,
    dates: sets.busesDates,
    // Every day this section can show, with the ones that are partial marked: the picker offers them all, and a
    // partial one is only ever reached on purpose.
    days: kind === 'train' ? (sets.trainsDates || []) : sets.busesDates
  }
}

// The read date(s) a section may print. from/to fall back to fetchedAt when a set does not carry a
// range, so an older index still renders one date rather than nothing.
// The day of an instant is Cairo's, like the date on every row: a read that starts at 01:46 in Cairo carries 23:46 of the
// day before in its UTC text, and printing that text's day said «yesterday» about rows read today (31 Dec 2026).
const cairoDay = instant => {
  const at = new Date(instant)
  return Number.isNaN(at.getTime()) ? instant.slice(0, 10) : at.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
}

export function readRange (dates) {
  // A set that carries the clock of its own read says so with it: the finish is what the reader prints, and the start
  // is what makes a range. A set that has only a finish says the start was not recorded instead of inventing one.
  const finished = str(dates && dates.readFinishedAt)
  const started = str(dates && dates.readStartedAt)
  if (finished) {
    const finishDay = cairoDay(finished)
    const startDay = started ? cairoDay(started) : ''
    if (startDay && startDay !== finishDay) return { from: startDay, to: finishDay, single: false, startUnknown: false, clock: { start: started, finish: finished } }
    return { from: finishDay, to: finishDay, single: true, startUnknown: !startDay, clock: { start: started, finish: finished } }
  }
  const from = str(dates && (dates.fetchedFrom || dates.fetchedAt))
  const to = str(dates && (dates.fetchedTo || dates.fetchedAt))
  if (!from) return { from: '', to: '', single: true, unknown: true }
  // A read cannot happen after the day it is for. When a set claims that, the read time was not recorded and the
  // stored value is the travel date standing in for it: printing it would date the read tomorrow. Say it is missing
  // instead of printing a day that has not happened.
  const travelDate = str(dates && dates.travelDate)
  if (travelDate && from.slice(0, 10) >= travelDate) return { from: '', to: '', single: true, unknown: true }
  return { from, to: to || from, single: from === (to || from) }
}

// The localStorage version key. It must differ between two sets that carry different dates,
// otherwise one set's cached rows can be served under the other set's date line.
export function snapshotKey (index, kind, travelDate) {
  const d = priceDatesFor(index, kind, travelDate)
  return d.travelDate + '|' + readRange(d).from + '|' + readRange(d).to
}
