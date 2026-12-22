// Merges a built train set into the published index.
//
// The train read (recipes/trains_set_from_enr.py) writes the day's chunk files and a summary at /tmp/train-set.json.
// Nothing in the repo took that summary and put it in the index: on 21 and 22 December the set entry, the header, the
// dated copies and the notes were written by hand in a patch, and a hand-written field is a field that can disagree
// with the data it names (meta.travelDateBuses named 21 while the file carried 22 for a whole day).
//
// This script is that missing step, and it invents nothing: the set is the summary the read produced, the two copies of
// the day come from syncDayCopies, the header and the notes come from prunePastDays/refreshIndexNotes. Run it after the
// read and before check-transport-snapshot.mjs.
//
// Usage: node scripts/merge-train-set.mjs [--set-file /tmp/train-set.json]
//                                        [--index public/data/transport-prices.index.json] [--today YYYY-MM-DD]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { prunePastDays } from './transport-fetch.mjs'
import { syncDayCopies } from './dayRecords.mjs'
import { cairoTomorrow } from './transport-date.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
// The same DST-safe arithmetic the read uses, one day back.
const cairoToday = () => cairoTomorrow(new Date(Date.now() - 24 * 60 * 60 * 1000))

const setFile = arg('set-file', '/tmp/train-set.json')
const indexFile = arg('index', 'public/data/transport-prices.index.json')
const today = arg('today', cairoToday())

if (!existsSync(setFile)) {
  console.error(`${setFile} is missing: the train read writes it, and a set that was not measured is not merged`)
  process.exit(1)
}
const summary = JSON.parse(readFileSync(setFile, 'utf8'))
const day = String(summary?.travelDate || '')
// A set is merged only when it says what it is: a day, a row count, both ends of the read, and its files.
for (const key of ['travelDate', 'fetchedAt', 'readStartedAt', 'readFinishedAt', 'rows', 'files']) {
  if (summary[key] == null || summary[key] === '') {
    console.error(`the set summary has no ${key}; refusing to write a set that does not describe itself`)
    process.exit(1)
  }
}
if (!Array.isArray(summary.files) || !summary.files.length) {
  console.error('the set summary names no files')
  process.exit(1)
}
if (String(summary.readStartedAt) === String(summary.readFinishedAt)) {
  console.error('the set window is zero width: that is a copied timestamp, not a measured read')
  process.exit(1)
}
const listed = summary.files.reduce((n, f) => n + (Number(f.rows) || 0), 0)
if (listed !== Number(summary.rows)) {
  console.error(`the set says ${summary.rows} rows and its files say ${listed}`)
  process.exit(1)
}

const index = JSON.parse(readFileSync(indexFile, 'utf8'))
index.meta = index.meta || {}
index.meta.sets = index.meta.sets || {}
index.meta.sets.trainsByDate = index.meta.sets.trainsByDate || {}
index.trains = index.trains || {}
if (index.meta.sets.trainsByDate[day]) {
  console.error(`${day} is already in the index; re-reading a published day is a person's decision, not this script's`)
  process.exit(1)
}
index.meta.sets.trainsByDate[day] = summary
const dates = new Set(Array.isArray(index.trains.dates) ? index.trains.dates : [])
dates.add(day)
index.trains.dates = [...dates].sort()

syncDayCopies(index)
prunePastDays(index, today)
writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
console.log(JSON.stringify({
  merged: day,
  rows: summary.rows,
  files: summary.files.length,
  window: [summary.readStartedAt, summary.readFinishedAt],
  trainsDates: index.trains.dates,
  header: index.meta.sets.trains?.travelDate,
  total: index.trains.total,
}))
