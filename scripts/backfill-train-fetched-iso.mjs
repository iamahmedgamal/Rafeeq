// Gives every train row the moment it was read, where that moment was recorded.
//
// Buses write `priceFetchedAt` as a full ISO timestamp because the bus reader knows the moment it started. The trains
// write a bare day and, until now, carried the moment only on the set (`readStartedAt`/`readFinishedAt`), so a reader
// could not tell when a train row was actually seen (Ahmed, 20 Dec 2026: "priceFetchedAtIso and fetchedAtIso are zero
// across 9,919 rows").
//
// The rule it follows is the writer's own (recipes/daily_trains_set.py): a time nobody recorded is not published. A
// set that recorded its clock gets the moment on every row and on the set; a set that recorded nothing keeps the day
// it has and no invented time. `priceFetchedAt` stays the day it always was: a date cannot become a clock, and the
// moment lives in `priceFetchedAtIso` beside it.
//
// Usage: node scripts/backfill-train-fetched-iso.mjs [--write]
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')
const DIR = path.join(root, 'public', 'data', 'transportPrices', 'train')

const sha256 = buf => createHash('sha256').update(buf).digest('hex')

/** The moment a set was read, or '' when it recorded none. The finish is what "when did we see this" means. */
export function readMoment(set) {
  const finish = typeof set?.readFinishedAt === 'string' ? set.readFinishedAt.trim() : ''
  if (finish) return finish
  const start = typeof set?.readStartedAt === 'string' ? set.readStartedAt.trim() : ''
  return start
}

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  const index = JSON.parse(readFileSync(INDEX, 'utf8'))
  const sets = index?.meta?.sets?.trainsByDate || {}
  const report = []
  let touched = 0
  for (const [date, set] of Object.entries(sets)) {
    const moment = readMoment(set)
    if (!moment) {
      report.push({ date, rows: Number(set?.rows) || 0, moment: '', changed: 0, note: 'the read recorded no clock; the day stays and no time is invented' })
      continue
    }
    let changed = 0
    for (const entry of set.files || []) {
      const file = path.join(DIR, entry.name)
      const raw = readFileSync(file)
      const rows = JSON.parse(raw.toString('utf8'))
      let dirty = false
      for (const row of rows) {
        if (row && row.priceFetchedAtIso !== moment) {
          row.priceFetchedAtIso = moment
          dirty = true
        }
      }
      if (dirty) {
        const next = Buffer.from(JSON.stringify(rows, null, 1) + '\n', 'utf8')
        if (process.argv.includes('--write')) writeFileSync(file, next)
        entry.sha256 = sha256(next)
        changed += rows.length
      }
    }
    if (set.fetchedAtIso !== moment) {
      set.fetchedAtIso = moment
      if (process.argv.includes('--write')) {
        // the set's own rows changed, so its record is rewritten with the index below
      }
    }
    touched += changed
    report.push({ date, rows: Number(set.rows) || 0, moment, changed })
  }
  console.log(JSON.stringify({ rowsTouched: touched, sets: report }, null, 2))
  if (process.argv.includes('--write')) {
    syncDayCopies(index)
    writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log('written')
  }
}
