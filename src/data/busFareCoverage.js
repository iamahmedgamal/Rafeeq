// What our bus fares actually cover, and what they do not.
// Written by the same refresh that writes src/data/transportPrices/bus/bus-1212-*, so the numbers cannot
// drift away from the rows: 609 of the 3,782 ordered pairs on GoBus's 57 sellable stations were read on
// 8 ديسمبر 2026 for travel 12 ديسمبر 2026. The remaining 3,173 pairs have no fare of ours, and the screen says
// so rather than letting a person believe the list is complete.
export const BUS_FARE_COVERAGE = {
  operator: 'Go Bus',
  operatorAr: 'جوباص',
  readAt: '2026-12-08',
  travelDate: '2026-12-12',
  pairsCovered: 609,
  // every ordered pair of the 62 stations the operator lists (62 x 61); 57 of those sell online
  pairsPossible: 3782,
  stationsSellable: 57,
  stationsListed: 62,
  rows: 1005,
  gobusRows: 1003,
  highjetRows: 2,
  classes: 9,
  fareMinEgp: 145,
  fareMaxEgp: 1300,
  sourcePattern: 'https://go-bus.com/api/getTrips?from=<station>&to=<station>&tripDate=dd%2FMM%2Fyyyy'
}
