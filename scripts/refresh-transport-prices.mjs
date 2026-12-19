// Refreshes the transport price snapshot: the chunks and the index in the same pass.
//
// The snapshot is written by a fetcher, and this repository does not have one: the buses are read per operator and the
// trains from obs.enr.gov.eg, and both reads live with the transport agent. So this script does not invent a read. It
// looks for scripts/transport-fetch.mjs, which must export
//
//   fetchTransportSnapshot({ travelDate, fetchedAt }) -> { buses: [...rows], trains: [{ origin, rows }] }
//
// and write public/data/transportPrices/{bus,train}/*.json plus public/data/transport-prices.index.json. When the
// module is not there the run fails here, loudly, instead of committing a snapshot that says the same thing as the day
// before.
//
// Usage: node scripts/refresh-transport-prices.mjs [--travel-date YYYY-MM-DD] [--fetched-at YYYY-MM-DD]
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fetcher = path.join(root, 'scripts/transport-fetch.mjs')
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const cairoToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const travelDate = arg('travel-date', cairoToday())
const fetchedAt = arg('fetched-at', cairoToday())

if (!existsSync(fetcher)) {
  console.error('::error::scripts/transport-fetch.mjs is missing, so there is no read to make.')
  console.error('A refresh with no fetcher would either publish yesterday again or publish a guess. The fetcher has to')
  console.error('land first (bus reads per operator, train reads from obs.enr.gov.eg), exporting')
  console.error('fetchTransportSnapshot({ travelDate, fetchedAt }) and writing the chunks with the index in one pass.')
  process.exit(2)
}

const { fetchTransportSnapshot } = await import(fetcher)
const snapshot = await fetchTransportSnapshot({ travelDate, fetchedAt })
const counts = {
  buses: snapshot?.buses?.length ?? 0,
  trains: Array.isArray(snapshot?.trains) ? snapshot.trains.reduce((total, part) => total + (part.rows?.length || 0), 0) : 0,
}
if (!counts.buses || !counts.trains) {
  console.error(`::error::the read came back empty (buses ${counts.buses}, trains ${counts.trains}); nothing is written`)
  process.exit(1)
}
console.log(`snapshot written for ${travelDate} (read ${fetchedAt}): ${counts.buses} bus rows, ${counts.trains} train rows`)
