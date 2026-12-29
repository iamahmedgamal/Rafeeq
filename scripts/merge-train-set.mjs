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
// The day the set is for, passed in: it is the only way to name a day whose set was never written.
const travelDate = arg('travel-date', '')

if (!existsSync(setFile)) {
  // A missing set is not an empty one (main, 28 Dec 2026: «غياب ملف القطرات = اليوم ناقص»). Exiting 1 here killed the
  // merge, the gate and the publish for a bus day that had been read whole, so one slow source took the whole night.
  // Now the absence is written down by name: trainsByDate is left untouched (a retry can still merge a set for the same
  // day), and nothing anywhere claims zero trains - the state is `missing`, which is a different sentence from `empty`.
  const missingDay = String(travelDate || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(missingDay)) {
    console.error(`${setFile} is missing and no --travel-date names the day it was for`)
    process.exit(1)
  }
  const index = JSON.parse(readFileSync(indexFile, 'utf8'))
  index.meta = index.meta || {}
  index.meta.trainReads = index.meta.trainReads || {}
  const previous = index.meta.trainReads[missingDay]
  const heldSet = index?.trains?.sets?.[missingDay]
  // A failed re-read does not un-merge a set that is already there (main, 29 Dec 2026: «يوم كامل وset مدمج مايتكتبش
  // عليه missing - الفشل يتسجل في lastAttempt والحالة تفضل merged»). 29 December: the day carried 39 files and 14,204
  // rows with `state: merged`, a later read of the same day produced no set, and this branch wrote `missing` over it -
  // and the gate refuses a day recorded as missing even when its set is complete, so a good train half became a day
  // that could not publish. The attempt is still written down, in its own field.
  if (previous?.state === 'merged' && heldSet) {
    previous.lastAttempt = {
      state: 'missing',
      at: new Date().toISOString(),
      why: 'the train read wrote no set: the step failed or ran out of its own time',
    }
    writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log(JSON.stringify({ merged: null, trainRead: 'kept', day: missingDay, previous: 'merged' }))
    process.exit(0)
  }
  // 29 Dec 2026 (main): ENR refuses a travel date that is today or past - `travel_date <= pass_date` in
  // recipes/trains_set_from_enr.py - so a day read on its own day can never carry a train set. That is not a short day,
  // it is a half that does not apply, and it is written down as its own state: `missing` would have the gate demand the
  // impossible every run and the coverage record chase a train set that cannot exist.
  if (missingDay <= today) {
    index.meta.trainReads[missingDay] = {
      state: 'notApplicable',
      at: new Date().toISOString(),
      why: `the read ran on ${today} for ${missingDay}: ENR answers only travel dates after the day it is asked, so no train set for this day could be read`,
    }
    writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log(JSON.stringify({ merged: null, trainRead: 'notApplicable', day: missingDay, today }))
    process.exit(0)
  }
  index.meta.trainReads[missingDay] = {
    state: 'missing',
    at: new Date().toISOString(),
    why: 'the train read wrote no set: the step failed or ran out of its own time',
  }
  writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
  console.log(JSON.stringify({ merged: null, trainRead: 'missing', day: missingDay }))
  process.exit(0)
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
// A day that is already in the index has nothing for this script to do, and that is not a failure. The nightly run
// can land on a day a manual run already covered (a delayed cron did exactly that on 23 December 2026, run
// 51265404311: both reads completed, the bus step said the day was already read, and this line then failed the job,
// skipped check/commit/publish and opened an issue that had to be closed by hand). Nothing is written here: the
// published entry stays exactly as it is, and re-reading a published day stays a person's decision.
if (index.meta.sets.trainsByDate[day]) {
  console.log(JSON.stringify({ merged: null, alreadyRead: day, note: 'the day is already in the index; nothing to merge' }))
  process.exit(0)
}
index.meta.sets.trainsByDate[day] = summary
const dates = new Set(Array.isArray(index.trains.dates) ? index.trains.dates : [])
dates.add(day)
index.trains.dates = [...dates].sort()

// The read that produced this set finished, so the day's train state is `merged` and not `missing`. Written beside the
// set, not inside it: the set is the read's own summary and nothing here edits it.
index.meta.trainReads = index.meta.trainReads || {}
index.meta.trainReads[day] = { state: 'merged', at: new Date().toISOString(), rows: Number(summary.rows) || 0 }

syncDayCopies(index)
// This merge adds a day; it does not delete one. On 29 Dec 2026 it passed the SNAPSHOT's own days as `publishedDays`,
// which says every day in the file has reached the site - so merging the 30th's train set dropped 27 and 28, buses and
// trains, the keep-step then refused the commit ("the snapshot does not hold buses 2026-12-27 ... which main publishes
// today") and the 19,848 rows that had just been read were thrown away. The step still runs for its other work - the
// train header, the notes, the bus opening header - with an empty list, which means nothing is treated as published and
// no day is pruned. Pruning is the publisher's job, and it is the publisher that knows what the site serves.
prunePastDays(index, today, { publishedDays: new Set() })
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
