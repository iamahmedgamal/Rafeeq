// One rule for «مشاويري», in one place: a saved row is a trip only while the catalog can answer for
// the service it names.
//
// The basket holds rows this phone and the account both keep, and each row names its service by id
// (svc). The catalog is not frozen: a service can be renamed, hidden or dropped between builds, and a
// row saved before that keeps pointing at an id nothing answers to. When that happened, the three
// places that read the basket disagreed about the same row - the button counted it, the panel dropped
// it without a word, and the home card offered it under a name that opens nothing - so the number, the
// list and the home card drifted apart on the same screen.
//
// Counting, drawing and previewing now all come through these three functions, so they cannot drift:
// the number is the length of the list the panel draws, and the home card is the first row of that
// same list.
//
// What this cannot fix is a row the catalog will never answer for again: it would be invisible
// everywhere and still sit in the account. Those are removed once, by orphanTrips(), which App.jsx
// uses to take them out of the phone and out of the account.

const list = (trips) => (Array.isArray(trips) ? trips : [])

// The rows the screen can actually draw: the service answers for the id.
export function tripsWithService(trips, findService) {
  if (typeof findService !== 'function') return []
  return list(trips).filter((row) => row && typeof row === 'object' && findService(row.svc))
}

// The rows nothing can ever draw again, because the catalog has no service with that id at all. A row
// whose service exists but is switched off right now is not one of these: it is only out of sight, and
// deleting it would delete an errand he still has.
export function orphanTrips(trips, catalogHas) {
  if (typeof catalogHas !== 'function') return []
  return list(trips).filter((row) => row && typeof row === 'object' && !catalogHas(row.svc))
}

// The errand the home card offers: the first row the screen would draw, never a row it would not.
export function upcomingTrip(trips, findService) {
  return tripsWithService(trips, findService)[0] || null
}
