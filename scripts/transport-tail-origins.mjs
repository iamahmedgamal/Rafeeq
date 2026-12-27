// The stations beyond the day's core, as a comma-separated list for `--origins`.
//
// main, 27 Dec 2026: «النواة اليومية = الـ١٠٠ نقطة قيام الأساسية… الذيل (محطات Go Bus الزيادة عن الـ١٠٠) يتقرا أسبوعيًا».
// The core is what `complete` is judged on and is read every night; the tail is the rest of Go Bus's own network, read
// once a week as an improvement. Splitting the read this way is the fix for the size problem - 3,192 pairs a night is
// what got the reader refused - and it changes the shape of the read, not its pace.
//
// Usage: node scripts/transport-tail-origins.mjs [--index public/data/transport-prices.index.json] [--dry-run]
// Prints one line: the tail origins, comma-separated. Empty output means the core already covers the network.
import { readFileSync } from 'node:fs'
import { gobusStations } from './transport-fetch.mjs'

const arg = (name, fallback = '') => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const flag = (name) => process.argv.includes(`--${name}`)

const indexPath = arg('index', 'public/data/transport-prices.index.json')
const index = JSON.parse(readFileSync(indexPath, 'utf8'))
const core = new Set((index?.meta?.busesBaseline?.origins || []).map((s) => String(s).trim()).filter(Boolean))
if (!core.size) {
  console.error(`::error::${indexPath} carries no busesBaseline.origins, so there is no core to subtract.`)
  process.exit(1)
}

const net = await fetch('https://go-bus.com/api/regionsWithStations')
if (!net.ok) {
  console.error(`::error::gobus network: HTTP ${net.status}`)
  process.exit(1)
}
const stations = gobusStations(await net.json()).filter((s) => s.from)
const tail = stations.filter((s) => !core.has(s.nameAr) && !core.has(s.nameEn) && !core.has(String(s.id)))
if (!flag('dry-run')) console.log(tail.map((s) => s.nameAr).join(','))
console.error(`core ${core.size} · gobus sellable-from ${stations.length} · tail ${tail.length}`)
