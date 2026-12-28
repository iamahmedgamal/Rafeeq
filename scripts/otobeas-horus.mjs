// Horus rows, read from the Otobeas resale marketplace because Horus publishes no booking API of its own.
//
// Horus's own site is a marketing page and its booking happens inside the Otobeas apps (com.otobeas.horus). Otobeas
// answers a plain public GET with no session, no token and no CSRF:
//
//   https://connect.otobeas.com/api/v1/ticket/customer/search?from=<cityId>&to=<cityId>&travelDate=<yyyy-mm-dd>&search_type=
//
// Two things here are not negotiable, and both come from measuring Otobeas against Super Jet's own API on 28 Dec 2026:
//
// 1. Otobeas is a RESALE MARKETPLACE, not the operator. Every row says so in `source`, and the screen must print it.
//    A marketplace price is not the company's price even when the two happen to be equal.
// 2. `details.bus.seats` does NOT mean the same thing for every company on the marketplace, so it is never printed as
//    availability here. Measured on 28 Dec 2026:
//      - Super Jet: seats 44, 38, 47, 49 on different trips, every one with booked_seats 0. A capacity cannot differ
//        between two departures of the same class, so for Super Jet `seats` is what is left.
//      - Horus: seats 56 for every Premium trip and 49 for every Smart trip, on both 28 and 29 Dec, with booked_seats
//        4, 2 and 12 on three of them. Constant per class with a separate booked counter is a capacity, so Horus's
//        availability is seats - booked_seats.
//    The discriminator is therefore: a value that varies between departures of one class is availability, a value that
//    is constant per class is capacity. It is per company, not a rule for the marketplace.
//
//    The subtraction was then confirmed from outside, on the marketplace's own trip card, which prints the number a
//    person sees before choosing a seat: Cairo -> Hurghada Premium showed "52 seats available of 56" against 56 - 4,
//    and Hurghada -> Cairo Smart showed "37 seats available of 49" against 49 - 12. Both matched, so Horus's seats are
//    published as seats - booked_seats and HORUS_SEATS_CONFIRMED is true.
//
// A trip is not one departure time: each trip carries its own boarding points, each with its own clock. The trip's
// top-level `boarding_timeStamp` belongs to the first boarding point, and printing it beside a station the user did not
// choose is how a person ends up at the wrong stop an hour early. So a row is built per boarding point, with that
// point's own time.
//
// The same trip arrives once per destination sub-route, so the raw list repeats: 52 Super Jet entries on 29 Dec were
// 15 trips. `trip_key` is the identity, and rows are counted after deduplicating on it.

/** The company Otobeas lists Horus under. Matched by id so a renamed display name cannot silently drop the rows. */
export const OTOBEAS_HORUS_COMPANY_ID = 56

/**
 * Whether `seats - booked_seats` is confirmed as Horus's availability by something outside this code. It is: on 28 Dec
 * 2026 the marketplace's own trip card printed "52 seats available of 56" for the Cairo -> Hurghada Premium trip and
 * "37 seats available of 49" for the Hurghada -> Cairo Smart trip, against 56 - 4 and 49 - 12. While this were false
 * every row would carry `seatsAvailable: null`, which the screen prints as availability not confirmed.
 */
export const HORUS_SEATS_CONFIRMED = true

/** Horus's own site: the page a person can open for the company the row belongs to. */
export const HORUS_PAGE = 'https://horustrans.com/'

/** What every Horus row says about where it came from. The screen prints this; it is not an internal note. */
export const OTOBEAS_SOURCE =
  'https://connect.otobeas.com/api/v1/ticket/customer/search (Otobeas resale marketplace, not the operator)'

const text = value => (typeof value === 'string' ? value.trim() : '')
const int = value => (Number.isSafeInteger(value) && value >= 0 ? value : null)

const hhmm = timestamp => {
  const match = /^\d{4}-\d{2}-\d{2}[ T](\d{2}):(\d{2})/.exec(String(timestamp || ''))
  return match ? `${match[1]}:${match[2]}` : null
}

/** The unique trips of one company from a search answer, in the order they first appeared. */
export function otobeasCompanyTrips (payload, companyId = OTOBEAS_HORUS_COMPANY_ID) {
  const rows = payload?.data
  const trips = []
  for (const block of Array.isArray(rows) ? rows : []) {
    for (const trip of Array.isArray(block?.trips) ? block.trips : []) {
      if (trip?.company?.id !== companyId) continue
      trips.push(trip)
    }
  }
  const seen = new Set()
  return trips.filter(trip => {
    const key = text(trip?.trip_key) || text(trip?.trip_mongo_id) || text(trip?.id)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * One row per (boarding point, destination, class) for the given day.
 *
 * `readAtIso` is when this script read Otobeas, and `fetchedAtIso` is Otobeas's own `fetched_at`, which is when the
 * marketplace read the operator. They are kept apart because they can be hours different, and the older one is the
 * one that says how fresh the price is.
 */
export function horusRows (payload, { date, readAtIso = null, sourceUrl = null } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return []
  const groups = new Map()
  let fetchedAtIso = null
  for (const trip of otobeasCompanyTrips(payload)) {
    const destination = text(trip?.to?.city?.city_name)
    const serviceClass = text(trip?.details?.class?.name) || null
    const price = Number.isFinite(trip?.price) ? trip.price : null
    // Kept for the day this is confirmed: for Horus `seats` is the coach's capacity and `booked_seats` the seats the
    // marketplace has sold, so the subtraction is the availability - but it has no second source to agree with yet.
    const seats = int(trip?.details?.bus?.seats)
    const booked = int(trip?.details?.bus?.booked_seats)
    const available = seats !== null && booked !== null && booked <= seats ? seats - booked : null
    const fetched = text(trip?.fetched_at)
    if (fetched && (!fetchedAtIso || fetched < fetchedAtIso)) fetchedAtIso = fetched
    if (!destination || price === null) continue
    for (const stop of Array.isArray(trip?.boarding_list) ? trip.boarding_list : []) {
      const origin = text(stop?.boarding_point?.name)
      const time = hhmm(stop?.date?.timestamp)
      if (!origin || !time) continue
      const key = `${origin}\u0000${destination}\u0000${serviceClass || ''}`
      const row = groups.get(key) || {
        origin,
        destination,
        serviceClass,
        prices: [],
        times: [],
        seats: [],
        trips: new Set()
      }
      row.prices.push(price)
      row.times.push(time)
      if (available !== null) row.seats.push(available)
      row.trips.add(text(trip?.trip_key) || `${time}-${price}`)
      groups.set(key, row)
    }
  }
  const slug = value => value.replace(/\s+/g, '')
  const rows = []
  for (const row of groups.values()) {
    const times = [...row.times].sort()
    rows.push({
      id: `horus-otobeas-${slug(row.origin)}-${slug(row.destination)}-${slug(row.serviceClass || 'class')}-${date}`,
      operator: 'Horus',
      origin: row.origin,
      destination: row.destination,
      originAr: row.origin,
      destinationAr: row.destination,
      stopsAr: [row.origin, row.destination],
      serviceClass: row.serviceClass,
      seatsAvailable: HORUS_SEATS_CONFIRMED && row.seats.length ? Math.max(...row.seats) : null,
      startFrom: Math.min(...row.prices),
      departureCount: row.trips.size,
      earliestDeparture: `${date}T${times[0]}`,
      priceTravelDate: date,
      priceFetchedAt: (fetchedAtIso || readAtIso || '').slice(0, 10) || null,
      priceFetchedAtIso: fetchedAtIso || readAtIso,
      // The link is the operator's own page; the marketplace query is what the row was actually read from, and it goes
      // where the Blue Bus distributor query goes - `dataSource` - instead of being presented as the source. A row whose
      // `sourceUrl` is an `/api/v1/...` endpoint is a link nobody can open (28 Dec 2026: the check that pins this went
      // red on the first Horus day).
      sourceUrl: HORUS_PAGE,
      dataSource: sourceUrl || OTOBEAS_SOURCE,
      source: OTOBEAS_SOURCE
    })
  }
  return rows.sort((a, b) => a.id.localeCompare(b.id))
}
