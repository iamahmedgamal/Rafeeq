// Searching the recorded ENR sample by station pair or by train number. The rows keep what the booking site
// printed; this file only reads them, so a station the sample never recorded cannot be offered and a fare that
// was never printed cannot appear.
export function railKey(value) {
  return String(value ?? '').trim().toLowerCase()
    .replace(/[٠-٩۰-۹]/g, digit => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10))
    .replace(/[أإآٱ]/g, 'ا').replace(/[ة]/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[\u064b-\u065f\u0640]/g, '').replace(/\s+/g, ' ')
}

export function railStations(rows) {
  const names = new Map()
  for (const row of rows) {
    for (const name of [row.originAr || row.origin, row.destinationAr || row.destination, ...(row.stopsAr || [])]) {
      if (name) names.set(railKey(name), name)
    }
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b, 'ar'))
}

export function searchRailJourneys(rows, {from, to, number, type, fareClass, sort} = {}) {
  const origin = railKey(from), destination = railKey(to), train = railKey(number)
  if ((!train && (!origin || !destination)) || (origin && origin === destination)) return []
  const journeys = new Map()
  const passing = new Map()
  for (const row of rows) {
    const start = railKey(row.originAr || row.origin)
    const end = railKey(row.destinationAr || row.destination)
    if (train && railKey(row.trainNumber) !== train) continue
    if ((type && row.trainTypeAr !== type) || (fareClass && row.serviceClassAr !== fareClass)) continue
    if ((origin && start !== origin) || (destination && end !== destination)) {
      // A recorded row that starts or ends elsewhere can still carry both stations on its own stop list. It has
      // no printed fare for the shorter hop, so it comes back as the stops only, never with the full-route price.
      if (!origin || !destination || fareClass || !row.stopsAr) continue
      const fromIndex = row.stopsAr.findIndex(name => railKey(name) === origin)
      const toIndex = row.stopsAr.findIndex((name, index) => index > fromIndex && railKey(name) === destination)
      if (fromIndex < 0 || toIndex < 0 || passing.has(row.trainNumber)) continue
      passing.set(row.trainNumber, {
        key: `segment-${row.trainNumber}`,
        trainNumber: row.trainNumber,
        trainTypeAr: row.trainTypeAr,
        originAr: row.stopsAr[fromIndex],
        destinationAr: row.stopsAr[toIndex],
        stopsAr: row.stopsAr.slice(fromIndex, toIndex + 1),
        fares: [],
        segmentOnly: true,
      })
      continue
    }
    const key = JSON.stringify([row.trainNumber, start, end, row.departAr, row.arriveAr, row.priceTravelDate])
    const journey = journeys.get(key) || {...row, key, fares: []}
    if (!journey.fares.some(fare => fare.serviceClassAr === row.serviceClassAr && fare.startFrom === row.startFrom)) journey.fares.push(row)
    journeys.set(key, journey)
  }
  const result = [...journeys.values()]
  if (train && !origin && !destination) {
    const routes = new Map()
    for (const journey of result) {
      const stops = journey.stopsAr?.length > 1 ? journey.stopsAr : [journey.originAr || journey.origin, journey.destinationAr || journey.destination]
      const key = JSON.stringify(stops.map(railKey))
      if (!routes.has(key)) routes.set(key, journey)
    }
    return [...routes.values()].sort((a, b) => (b.stopsAr?.length || 0) - (a.stopsAr?.length || 0))
  }
  const price = journey => Math.min(...journey.fares.map(fare => Number.isFinite(fare.startFrom) ? fare.startFrom : Infinity))
  const directNumbers = new Set(result.map(journey => journey.trainNumber))
  result.sort((a, b) => (sort === 'price' ? price(a) - price(b) : 0) || String(a.departAr || '').localeCompare(String(b.departAr || '')))
  return [...result, ...[...passing.values()].filter(journey => !directNumbers.has(journey.trainNumber))]
}
