// Which dates a transport price section is allowed to claim.
// transportPrices.index.json carries one scalar travelDate/fetchedAt pair plus a per-set pair.
// The scalar pair is the BUS values only: meta.dateScope says the 19,393 train rows are dated
// 2026-12-02 and must never be labelled with the bus date. This module is the one place that
// decides, so a component cannot reach for the scalar and get away with it.
//
// A set's read date is a range when its rows were read on more than one day. Printing one day for a
// set read across two is its own small lie, so fetchedFrom/fetchedTo come from the rows themselves
// and readRange says whether the set is single-dated.
const str = v => (v == null ? '' : String(v))
const pair = s => ({ travelDate: str(s && s.travelDate), fetchedAt: str(s && s.fetchedAt), fetchedFrom: str(s && s.fetchedFrom), fetchedTo: str(s && s.fetchedTo) })
const same = (a, b) => a.travelDate === b.travelDate && a.fetchedAt === b.fetchedAt

// The bus side is not one set any more: it is one set per travel date, and the picker chooses the
// date before the origin. This reads them in the index's own order and never invents a set.
export function busSets (index) {
  const b = (index && index.buses) || {}
  const dates = Array.isArray(b.dates) ? b.dates : []
  const sets = b.sets || {}
  return dates
    .filter(d => sets[d] && sets[d].travelDate)
    .map(d => ({ ...pair(sets[d]), date: d, total: Number(sets[d].total) || 0 }))
}

export function priceSets (index) {
  const meta = (index && index.meta) || {}
  const sets = meta.sets || {}
  const dated = busSets(index)
  // The default bus set is the newest travel date the index holds, not the first in the list:
  // a screen that opens on the oldest day we still keep shows the stalest price it has.
  // The scalar pair IS the newest bus set's pair.
  const newest = dated.length ? dated.reduce((a, b) => (a.date >= b.date ? a : b)) : null
  const buses = newest
    ? { travelDate: newest.travelDate, fetchedAt: newest.fetchedAt, fetchedFrom: newest.fetchedFrom, fetchedTo: newest.fetchedTo }
    : pair(sets.buses).travelDate
      ? pair(sets.buses)
      : { travelDate: str(meta.travelDateBuses || meta.travelDate), fetchedAt: str(meta.fetchedAtBuses || meta.fetchedAt), fetchedFrom: '', fetchedTo: '' }
  // Trains never fall back to the scalar pair. An empty pair means "not dated", and the
  // component then makes no date claim rather than an untrue one.
  const trains = pair(sets.trains).travelDate
    ? pair(sets.trains)
    : { travelDate: str(meta.travelDateTrains), fetchedAt: str(meta.fetchedAtTrains), fetchedFrom: '', fetchedTo: '' }
  return { buses, trains, disagree: !same(buses, trains), busesDates: dated }
}

// travelDate picks one of the bus sets. Without it the newest set is the answer, so every existing
// caller keeps working; a date the index does not carry is ignored rather than rendered as blank.
export function priceDatesFor (index, kind, travelDate) {
  const sets = priceSets(index)
  const picked = kind === 'train' ? null : sets.busesDates.find(x => x.date === travelDate)
  const own = kind === 'train' ? sets.trains : (picked || sets.buses)
  return { ...own, kind: kind === 'train' ? 'train' : 'bus', disagree: sets.disagree, buses: sets.buses, trains: sets.trains, dates: sets.busesDates }
}

// The read date(s) a section may print. from/to fall back to fetchedAt when a set does not carry a
// range, so an older index still renders one date rather than nothing.
export function readRange (dates) {
  const from = str(dates && (dates.fetchedFrom || dates.fetchedAt))
  const to = str(dates && (dates.fetchedTo || dates.fetchedAt))
  if (!from) return { from: '', to: '', single: true }
  return { from, to: to || from, single: from === (to || from) }
}

// The localStorage version key. It must differ between two sets that carry different dates,
// otherwise one set's cached rows can be served under the other set's date line.
export function snapshotKey (index, kind, travelDate) {
  const d = priceDatesFor(index, kind, travelDate)
  return d.travelDate + '|' + readRange(d).from + '|' + readRange(d).to
}
