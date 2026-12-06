// Which dates a transport price section is allowed to claim.
// transportPrices.index.json carries one scalar travelDate/fetchedAt pair plus a per-set pair.
// The scalar pair is the BUS values only: meta.dateScope says the 19,393 train rows are dated
// 2026-12-02 and must never be labelled with the bus date. This module is the one place that
// decides, so a component cannot reach for the scalar and get away with it.
const str = v => (v == null ? '' : String(v))
const pair = s => ({ travelDate: str(s && s.travelDate), fetchedAt: str(s && s.fetchedAt) })
const same = (a, b) => a.travelDate === b.travelDate && a.fetchedAt === b.fetchedAt

export function priceSets (index) {
  const meta = (index && index.meta) || {}
  const sets = meta.sets || {}
  // Buses fall back to the scalar pair: the scalar pair IS the bus pair.
  const buses = pair(sets.buses).travelDate
    ? pair(sets.buses)
    : { travelDate: str(meta.travelDateBuses || meta.travelDate), fetchedAt: str(meta.fetchedAtBuses || meta.fetchedAt) }
  // Trains never fall back to the scalar pair. An empty pair means "not dated", and the
  // component then makes no date claim rather than an untrue one.
  const trains = pair(sets.trains).travelDate
    ? pair(sets.trains)
    : { travelDate: str(meta.travelDateTrains), fetchedAt: str(meta.fetchedAtTrains) }
  return { buses, trains, disagree: !same(buses, trains) }
}

export function priceDatesFor (index, kind) {
  const sets = priceSets(index)
  const own = kind === 'train' ? sets.trains : sets.buses
  return { ...own, kind: kind === 'train' ? 'train' : 'bus', disagree: sets.disagree, buses: sets.buses, trains: sets.trains }
}

// The localStorage version key. It must differ between two sets that carry different dates,
// otherwise one set's cached rows can be served under the other set's date line.
export function snapshotKey (index, kind) {
  const d = priceDatesFor(index, kind)
  return d.travelDate + '|' + d.fetchedAt
}
