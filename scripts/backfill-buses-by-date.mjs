// Copies a bus day's row count and completeness into meta.sets.busesByDate.
//
// Why this exists: the native parser reads meta.sets.busesByDate, and the days written before the writer learned to
// fill it carry only the dates. The numbers are already in the same file - buses.sets[day].total and .complete, under
// the same 90%-of-the-widest rule - so this copies them across and invents nothing. The writer fills the field on
// every new read (scripts/transport-fetch.mjs, mergeWebSet); this is for a snapshot written before that.
//
// Usage: node scripts/backfill-buses-by-date.mjs [--write]
//   Without --write it prints what it would change and exits non-zero when something is missing, so a check can use it.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')

/** The map with every bus day's rows and complete filled in. Pure, so a test can pin it. */
export function backfillBusesByDate(index) {
  const sets = index?.buses?.sets || {}
  index.meta = index.meta || {}
  index.meta.sets = index.meta.sets || {}
  const map = (index.meta.sets.busesByDate = index.meta.sets.busesByDate || {})
  let changed = 0
  for (const [day, set] of Object.entries(sets)) {
    const entry = (map[day] = map[day] || { travelDate: day })
    const rows = Number(set?.total) || 0
    const complete = set?.complete === true
    if (entry.rows !== rows || entry.complete !== complete) changed += 1
    entry.rows = rows
    entry.complete = complete
    if (set?.readStartedAt) entry.readStartedAt = set.readStartedAt
    if (set?.readFinishedAt) entry.readFinishedAt = set.readFinishedAt
  }
  return { index, changed }
}

/** Days the parser would read without a row count or a completeness flag. */
export function daysMissingFacts(index) {
  const sets = index?.buses?.sets || {}
  const map = index?.meta?.sets?.busesByDate || {}
  return Object.keys(sets).filter(day => {
    const entry = map[day]
    return !entry || typeof entry.rows !== 'number' || typeof entry.complete !== 'boolean'
  })
}

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  const raw = readFileSync(INDEX, 'utf8')
  const before = JSON.parse(raw)
  const missing = daysMissingFacts(before)
  const { index, changed } = backfillBusesByDate(before)
  const days = Object.keys(index.buses?.sets || {})
  console.log(JSON.stringify({ days, missing, changed }, null, 2))
  if (process.argv.includes('--write')) {
    syncDayCopies(index)
    writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log('written')
  } else if (missing.length) {
    console.error(`::error::${missing.join(', ')} still lack rows/complete; run with --write`)
    process.exitCode = 1
  }
}
