// What our bus fares actually cover, and what they do not.
// Recomputed on 14 December 2026 from the Go Bus read of the 14 December 2026 travel date, made on 14 December 2026:
// 616 ordered pairs queried, 495 of them returning a trip. That is the one travel day Go Bus is read for now, so the
// covered count is counted over that day only, never over every set day the index holds. 495 of the 3,782 ordered
// pairs on the operator's network carry a fare of ours; the rest have none, and the screen says so rather than
// letting a person believe the list is complete.
// The network size (62 stations, 57 selling online) is the operator's own station list as read on 8 December 2026. It
// is the denominator, not a count of our rows, and it is dated separately on the screen so the two cannot be confused.
export const BUS_FARE_COVERAGE = {
  operator: 'Go Bus',
  operatorAr: 'جوباص',
  readAt: '2026-12-14',
  travelDate: '2026-12-14',
  pairsCovered: 495,
  // every ordered pair of the 62 stations the operator lists (62 x 61); 57 of those sell online
  pairsPossible: 3782,
  stationsSellable: 57,
  stationsListed: 62,
  stationsListedReadAt: '2026-12-08',
  rows: 747,
  classes: 8,
  fareMinEgp: 160,
  fareMaxEgp: 1450,
  sourcePattern: 'https://go-bus.com/api/getTrips?from=<station>&to=<station>&tripDate=dd%2FMM%2Fyyyy'
}
