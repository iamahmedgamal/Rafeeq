#!/usr/bin/env node
/**
 * recompute-bus-day-complete.mjs — rewrites each bus day's `complete` with the operator rule, on the published index.
 *
 * The rule lives in one place (markBusDayComplete in transport-fetch.mjs): a day is complete when it holds at least
 * 90% of the widest day the index carries AND every operator that appears on any day of the window appears on it too.
 * The 90% half alone said 19 December 2026 was complete with two companies on it, because Blue Bus reports three
 * origins and its absence cost the day almost nothing in rows.
 *
 * This script exists because the flag is written by the fetcher, and the index already published was written by the
 * older rule. It changes the flag and nothing else: no row, no file, no date, no total. meta.sets.busesByDate follows
 * the set, because the native parser reads that map and not buses.sets.
 *
 * Usage: node scripts/recompute-bus-day-complete.mjs [--write]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { busOperatorsInWindow, markBusDayComplete } from './transport-fetch.mjs'
import { baselineOf, setBaseline } from './dayBaseline.mjs'
import { expectedBusOperators } from './busOperators.mjs'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// --index lets a test point the script at a fixture: the rule it applies has to be provable without writing the
// published index (25 Dec 2026).
const indexArg = process.argv.indexOf('--index')
const INDEX = indexArg > -1 ? path.resolve(process.argv[indexArg + 1]) : path.join(root, 'public', 'data', 'transport-prices.index.json')
const write = process.argv.includes('--write')

const index = JSON.parse(readFileSync(INDEX, 'utf8'))
const sets = index?.buses?.sets
if (!sets || typeof sets !== 'object') {
  console.error('::error::the published index carries no bus sets')
  process.exit(1)
}

const before = Object.fromEntries(Object.entries(sets).map(([day, set]) => [day, set?.complete === true]))
// The list a day is judged against comes from scripts/busOperators.mjs, not from the days being judged: a company
// missing from every day of the window would otherwise never appear here at all.
const expected = [...new Set([...expectedBusOperators(), ...busOperatorsInWindow(sets)])]
// The network travels with the call, exactly as the writer does it (transport-fetch.mjs). Without it the per-operator
// rule is skipped and the day is judged by the row share alone, which is how this script marked 26 Dec 2026 complete
// with Go Bus at 47 origins of 57 and Super Jet at 41 of 56 (25 Dec 2026).
const network = index?.meta?.busesNetwork?.operators || null
setBaseline(index, 'buses', markBusDayComplete(sets, undefined, baselineOf(index, 'buses'), { network }).baseline)

const rows = []
let changed = 0
for (const day of Object.keys(sets).sort()) {
  const set = sets[day]
  const have = [...new Set((set?.origins || []).map(o => o?.operator).filter(Boolean))].sort()
  const missing = expected.filter(op => !have.includes(op))
  const after = set?.complete === true
  if (before[day] !== after) changed += 1
  const entry = index.meta?.sets?.busesByDate?.[day]
  if (entry) entry.complete = after
  rows.push({ day, rows: Number(set?.total) || 0, operators: have.length, missing, before: before[day], after })
}

for (const r of rows) {
  console.log(`${r.day}  rows=${r.rows}  operators=${r.operators}  complete ${r.before} -> ${r.after}${r.missing.length ? `  missing: ${r.missing.join(', ')}` : ''}`)
}
console.log(`operators in the window: ${expected.join(', ')}`)
console.log(`${changed} day(s) changed, ${Object.keys(sets).length} bus day(s) checked`)

// The train header names the same day the bus header names (Ahmed, 25 Dec 2026). The writer's own normalize and the
// bundle sync each keep that true, but a read that only touches the buses leaves the train header on the newest day it
// carries - and then one index says 26 Dec for the trains and 25 Dec for the buses. Doing it here means every cycle
// that republishes the flags also republishes the one-day invariant.
const alignTrainHeader = () => {
  const busDay = String(index?.meta?.sets?.buses?.travelDate || '')
  const dated = index?.meta?.sets?.trainsByDate || {}
  const set = busDay ? dated[busDay] : null
  if (!set || !index.trains) return false
  if (String(index.meta.sets?.trains?.travelDate || '') === busDay) return false
  const header = (set.files || []).map(f => ({ origin: f.originAr || f.origin, file: f.name, rows: f.rows, sha256: f.sha256 }))
  index.trains.origins = header.filter(o => o && o.file)
  // trains.total means every row the file carries, summed over its dated sets - the same meaning buses.total has.
  index.trains.total = Object.values(dated).reduce((n, d) => n + (Number(d?.rows) || 0), 0)
  index.meta.sets.trains = { travelDate: busDay, fetchedAt: set.fetchedAt || '', fetchedFrom: set.fetchedFrom || '', fetchedTo: set.fetchedTo || '', ...(set.fetchedAtIso ? { fetchedAtIso: set.fetchedAtIso } : {}) }
  return true
}
const aligned = alignTrainHeader()
if (aligned) console.log(`trains header moved to the bus day (${index.meta.sets.buses.travelDate})`)

if (!write) {
  console.log('dry run: nothing written (pass --write)')
  process.exit(0)
}
if (changed || aligned) {
  syncDayCopies(index)
  writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
  console.log(`wrote ${path.relative(root, INDEX)}`)
} else {
  console.log('nothing to write: every flag already agrees with the rule and the two headers name one day')
}
