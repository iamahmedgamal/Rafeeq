// What our bus fares actually cover, and what they do not.
// Recomputed on 20 December 2026 from the Go Bus read of the 21 December 2026 travel date: 981 rows carrying a fare,
// across 551 ordered pairs of stations. The set is read for the NEXT travel day, because the operator is still
// publishing today's departures as the day goes on - today's set shrinks all day as departures leave, so a study over it
// would describe a morning, not the network. (For the record, today's own read on 20 December carried 825 rows across
// 499 pairs, and it will be smaller again by the evening.)
//
// It used to be dated to 19 December, a day the index no longer carries: the app publishes today and tomorrow only,
// because a past day cannot be read whole. A coverage line describing a day nobody can open is a line about nothing.
//
// 551 of the 3,782 ordered pairs on the operator's network carry a fare of ours; the rest have none, and the screen says
// so rather than letting a person believe the list is complete. The network size (62 stations, 57 selling online) is the
// operator's own station list as read on 8 December 2026. It is the denominator, not a count of our rows, and it is
// dated separately on the screen so the two cannot be confused.
export const BUS_FARE_COVERAGE = {
  operator: 'Go Bus',
  operatorAr: 'جوباص',
  readAt: '2026-12-20',
  travelDate: '2026-12-21',
  pairsCovered: 551,
  // every ordered pair of the 62 stations the operator lists (62 x 61); 57 of those sell online
  pairsPossible: 3782,
  stationsSellable: 57,
  stationsListed: 62,
  stationsListedReadAt: '2026-12-08',
  rows: 981,
  classes: 9,
  fareMinEgp: 160,
  fareMaxEgp: 1450,
  sourcePattern: 'https://go-bus.com/api/getTrips?from=<station>&to=<station>&tripDate=dd%2FMM%2Fyyyy'
}
