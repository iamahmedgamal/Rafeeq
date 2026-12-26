// Identity is exact origin + destination + calendar day, never just train number/departure.
// JSON tuples avoid delimiter collisions and make the distinction explicit.
export const enrJourneyKey = (from, to, date) => JSON.stringify([String(from ?? ''), String(to ?? ''), String(date ?? '')])
export const enrTripKey = (journeyKey, train) => JSON.stringify([journeyKey, String(train.no), String(train.departIso)])

// One epoch for board, stops and seat responses; a refresh, route change, clear or unmount
// invalidates all outstanding reads. The guard affects rendering only, not network truth.
export function createEnrRequestGuard() {
  let generation = 0
  return {
    begin: () => ++generation,
    snapshot: () => generation,
    invalidate: () => { ++generation },
    accepts: token => token === generation,
  }
}
