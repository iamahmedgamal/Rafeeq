// Gives every dated train set the list of files it owns, instead of leaving a reader to guess the names.
//
// Ahmed, 20 Dec 2026: deriving `train-MMDD-01..39` from the date is not a contract - the first day with 38 files
// instead of 39 makes a reader ask for a file that is not there, and it either falls over or shows a day that is
// missing a station without saying so. So each set carries its own list: name, rows and sha256, the same facts the
// header set has always carried in trains.origins[].
//
// Usage: node scripts/add-train-files-to-sets.mjs [--check]
//   --check  report what is missing or wrong and exit 1 instead of writing.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { markBusDayComplete } from './transport-fetch.mjs'
import { markDaysComplete, baselineOf, setBaseline } from './dayBaseline.mjs'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEXES = ['public/data/transport-prices.index.json', 'src/data/transportPrices.index.json']
const TRAIN_DIR = path.join(root, 'public/data/transportPrices/train')
const checkOnly = process.argv.includes('--check')
const problems = []

const sha256 = file => createHash('sha256').update(readFileSync(path.join(TRAIN_DIR, file))).digest('hex')
const rowsOf = file => {
  const rows = JSON.parse(readFileSync(path.join(TRAIN_DIR, file), 'utf8'))
  if (!Array.isArray(rows)) throw new Error(`${file} is not a list of rows`)
  return rows.length
}

// The station a chunk belongs to, read off the chunk itself. A reader has to know which station a file is for before
// it can load it, and nothing may be derived from a file name: the header set lists its origins, and a dated set has
// to do the same. Both names are carried - the Arabic one the picker shows, and the operator's own spelling.
const stationOf = file => {
  const rows = JSON.parse(readFileSync(path.join(TRAIN_DIR, file), 'utf8'))
  const first = rows.length ? rows[0] : {}
  return { originAr: String(first.originAr || ''), origin: String(first.origin || '') }
}

// The files of one day, as they are on disk. Nothing is derived from a count: the directory is the truth, so a day
// that came back with one station fewer says so in its own list.
const filesForDay = date => {
  const stamp = String(date).slice(5).replace('-', '')
  if (!existsSync(TRAIN_DIR)) return []
  return readdirSync(TRAIN_DIR)
    .filter(name => name.startsWith(`train-${stamp}-`) && name.endsWith('.json'))
    .sort()
}

let wrote = false
for (const rel of INDEXES) {
  const full = path.join(root, rel)
  if (!existsSync(full)) continue
  const index = JSON.parse(readFileSync(full, 'utf8'))
  const sets = index?.meta?.sets
  const byDate = sets?.trainsByDate
  if (!byDate || typeof byDate !== 'object') continue
  const headerDate = sets?.trains?.travelDate || ''
  for (const [date, set] of Object.entries(byDate)) {
    // The header day keeps its original file names and the index already names them; every later day is named for
    // its own date.
    const names = date === headerDate && Array.isArray(index?.trains?.origins)
      ? index.trains.origins.map(o => o.file)
      : filesForDay(date)
    const files = []
    for (const name of names) {
      if (!existsSync(path.join(TRAIN_DIR, name))) { problems.push(`${rel}: ${date} names ${name}, which is not there`); continue }
      const station = stationOf(name)
      files.push({ name, originAr: station.originAr, origin: station.origin, rows: rowsOf(name), sha256: sha256(name) })
    }
    const total = files.reduce((n, f) => n + f.rows, 0)
    if (Number.isFinite(set?.rows) && total !== set.rows) problems.push(`${rel}: ${date} says ${set.rows} rows and its files hold ${total}`)
    set.files = files
  }
  // A day read on its own day comes back with roughly half the rows of a day read a day early: ENR only offers a
  // train while it still has seats, so the nearest day is the emptiest. A set is complete when it holds at least 90%
  // of the widest day the index carries - the threshold is stated here because a number without one is a guess.
  // The reference is the stored baseline, never "the widest day in this file" - that yardstick moves with the window
  // and turned a 670-row day into a complete one on 25 Dec 2026 (scripts/dayBaseline.mjs).
  setBaseline(index, 'trains', markDaysComplete({ days: byDate, baseline: baselineOf(index, 'trains'), rowsKey: 'rows' }).baseline)
  // The buses carry the same flag for the same reason: a day read in its own day comes back as a sample, and the
  // screen must not open on it. Computed here too so an index that was built before the rule existed gets it.
  // The bus flag uses the fetcher's own rule, from the fetcher itself: 90% of the widest day AND every operator in the
  // window present on the day. Two copies of that rule would drift, and this script runs rarely enough that a drift
  // would be found by a user rather than by us.
  const busSets = index?.buses?.sets && typeof index.buses.sets === 'object' ? index.buses.sets : {}
  // The network goes with the call, as the writer does it (transport-fetch.mjs). Without it the per-operator rule is
  // skipped and only the row share decides, which is how a short day gets flagged whole (25 Dec 2026).
  setBaseline(index, 'buses', markBusDayComplete(busSets, undefined, baselineOf(index, 'buses'), { network: index?.meta?.busesNetwork?.operators || null }).baseline)
  if (checkOnly) continue
  // Both copies of every day are written from one record, never one at a time (scripts/dayRecords.mjs).
  syncDayCopies(index)
  writeFileSync(full, JSON.stringify(index, null, 1) + '\n', 'utf8')
  wrote = true
  console.log(`${rel}: files listed for ${Object.keys(byDate).join(', ')}`)
}

if (problems.length) {
  console.error('train set files FAILED:')
  for (const problem of problems) console.error(' - ' + problem)
  process.exit(1)
}
if (!wrote && !checkOnly) console.log('no index carried meta.sets.trainsByDate; nothing to do')
