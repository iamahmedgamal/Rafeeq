// Recompute every bus day's `complete` flag with the rule as it stands, once, and show the change before making it.
//
// 29 Dec 2026: the rule moved from "every operator reached its own published network" to "every core origin answered"
// (main: «complete = كل وجهات الـcore اتردّت»). The flags already in the index were written by the old rule, so they are
// stale until something rewrites them - and a stale flag is not a cosmetic problem: `complete:false` on a day that is
// whole keeps it out of what the app treats as a finished day, and `complete:true` on a short day tells a person the
// network is thinner than it is.
//
// Dry run by default, and it prints the table before it writes anything. `--write` is explicit.
//
// Usage: node scripts/recompute-complete.mjs [--index public/data/transport-prices.index.json] [--write]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { markBusDayComplete } from './transport-fetch.mjs'
import { expectedBusOperators } from './busOperators.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const indexFile = arg('index', 'public/data/transport-prices.index.json')
const write = process.argv.includes('--write')

if (!existsSync(indexFile)) {
  console.error(`${indexFile} is not there`)
  process.exit(1)
}
const index = JSON.parse(readFileSync(indexFile, 'utf8'))
const sets = index?.buses?.sets && typeof index.buses.sets === 'object' ? index.buses.sets : {}
const baseline = index?.meta?.busesBaseline || null
const coreOrigins = Array.isArray(baseline?.origins) ? baseline.origins.map((name) => String(name).trim()).filter(Boolean) : []
if (!coreOrigins.length) {
  console.error('the index carries no published baseline, so there is no core to judge a day against')
  process.exit(1)
}

const before = Object.fromEntries(Object.entries(sets).map(([day, set]) => [day, set?.complete === true]))
// The rule itself, not a copy of it: the same function the writer and the gate use.
const judged = JSON.parse(JSON.stringify(sets))
markBusDayComplete(judged, expectedBusOperators(), baseline, {
  network: index?.meta?.busesNetwork?.operators || null,
  networkCore: index?.meta?.busesNetwork?.core || null,
  networkRequired: true,
})

const rows = []
const unsafe = []
for (const day of Object.keys(sets).sort()) {
  const set = judged[day] || {}
  const present = new Set((sets[day]?.origins || []).map((origin) => String(origin?.origin || '').trim()).filter(Boolean))
  const missingCore = coreOrigins.filter((name) => !present.has(name))
  const after = set.complete === true
  rows.push({ day, before: before[day], after, coreOrigins: coreOrigins.length, presentCore: coreOrigins.length - missingCore.length, missingCore: missingCore.length })
  // The guard main asked for: a day may not be called whole while an origin is missing.
  if (after && missingCore.length) unsafe.push({ day, missingCore: missingCore.length })
}

for (const row of rows) {
  console.log(`${row.day} | complete ${row.before ? 'true ' : 'false'} -> ${row.after ? 'true ' : 'false'} | core ${row.presentCore}/${row.coreOrigins} | missingCore ${row.missingCore}`)
}

if (unsafe.length) {
  for (const item of unsafe) console.error(`::error::${item.day} would be complete:true with ${item.missingCore} core origin(s) missing`)
  console.error('refusing to write: a day cannot be complete while a core origin is missing')
  process.exit(1)
}

const changed = rows.filter((row) => row.before !== row.after)
if (!write) {
  console.log(JSON.stringify({ file: indexFile, days: rows.length, changed: changed.length, written: false }))
  process.exit(0)
}
for (const day of Object.keys(sets)) sets[day].complete = judged[day].complete === true
writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
console.log(JSON.stringify({ file: indexFile, days: rows.length, changed: changed.length, written: true }))
