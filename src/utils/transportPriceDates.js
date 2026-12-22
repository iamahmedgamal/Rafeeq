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

// What a day's numbers are, in three states rather than two.
//   complete - a whole day, read as wide as the widest day held.
//   running  - TODAY. Its numbers fall all day on their own: every departure that leaves stops being sold, so a day
//              read at 00:53 holds fewer trains than the same day read the evening before, and re-reading it later
//              makes it smaller, not bigger (measured on ENR, 20 Dec 2026: 37 trips today against 128 tomorrow on the
//              same four pairs, and 0 for the day that had passed). Today is not a broken read, so it is not called
//              partial; it is the day people are standing in, and it opens by default with one line saying why the
//              numbers move.
//   partial  - a day that has passed and still is not a whole day: that one is a read that came back short.
const dayState = (day, today) => (day.complete ? 'complete' : day.date === today ? 'running' : 'partial')

// A refresh that stops is the failure worth naming, for buses and trains alike. The index carries more than one day,
// so an old day inside it is normal; what proves the refresh is alive is the NEWEST day it carries. True means the
// newest day has passed, i.e. nothing has been read since, and that is the state the check exists to catch.
export const refreshStopped = (dates, today) => {
  const newest = (dates || []).map(str).filter(Boolean).sort().at(-1) || ''
  return !newest || newest < today
}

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

export function priceSets (index, today = todayCairo()) {
  const meta = (index && index.meta) || {}
  const sets = meta.sets || {}
  const dated = busSets(index).map(day => ({ ...day, state: dayState(day, today) }))
  // The default bus set is the newest travel date the index holds, not the first in the list:
  // a screen that opens on the oldest day we still keep shows the stalest price it has.
  // The scalar pair IS the newest bus set's pair.
  // The default bus day is the newest COMPLETE one: a day read in its own day comes back as a sample, and opening on
  // it would show a thin network as if it were the whole one. With no complete day at all, the newest is the answer and
  // the screen says it is partial.
  // Today first, for the same reason as the trains: the newest complete day is tomorrow when tomorrow has been read.
  const completeBuses = dated.filter(day => day.complete)
  const pool = completeBuses.length ? completeBuses : dated
  // Today opens the section whether it is whole or not: it is the day the person is standing in, and the line under
  // the picker says the numbers move. A day that has passed still has to be whole to be chosen over it.
  const todayBus = dated.find(day => day.date === today)
  const newest = todayBus || (pool.length ? pool.reduce((a, b) => (a.date >= b.date ? a : b)) : null)
  const buses = newest
    ? { travelDate: newest.travelDate, fetchedAt: newest.fetchedAt, fetchedFrom: newest.fetchedFrom, fetchedTo: newest.fetchedTo, readStartedAt: newest.readStartedAt, readFinishedAt: newest.readFinishedAt, complete: newest.complete, state: newest.state, date: newest.date }
    : pair(sets.buses).travelDate
      ? pair(sets.buses)
      : { travelDate: str(meta.travelDateBuses || meta.travelDate), fetchedAt: str(meta.fetchedAtBuses || meta.fetchedAt), fetchedFrom: '', fetchedTo: '' }
  // Trains are one set per travel day too. The default is the newest complete set: a day read on the day itself holds
  // about half the rows, and opening on it would show a partial day as if it were the whole one.
  const trainDated = trainSets(index).map(day => ({ ...day, state: dayState(day, today) }))
  const trainPick = defaultTrainSet(trainDated, today)
  // Trains never fall back to the scalar pair. An empty pair means "not dated", and the
  // component then makes no date claim rather than an untrue one.
  const trains = trainPick
    ? { travelDate: trainPick.travelDate, fetchedAt: trainPick.fetchedAt, fetchedFrom: trainPick.fetchedFrom, fetchedTo: trainPick.fetchedTo, readStartedAt: trainPick.readStartedAt, readFinishedAt: trainPick.readFinishedAt, complete: trainPick.complete, state: trainPick.state, files: trainPick.files, date: trainPick.date }
    : pair(sets.trains).travelDate
      ? pair(sets.trains)
      : { travelDate: str(meta.travelDateTrains), fetchedAt: str(meta.fetchedAtTrains), fetchedFrom: '', fetchedTo: '' }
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
export function readRange (dates) {
  // A set that carries the clock of its own read says so with it: the finish is what the reader prints, and the start
  // is what makes a range. A set that has only a finish says the start was not recorded instead of inventing one.
  const finished = str(dates && dates.readFinishedAt)
  const started = str(dates && dates.readStartedAt)
  if (finished) {
    const finishDay = finished.slice(0, 10)
    const startDay = started ? started.slice(0, 10) : ''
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
