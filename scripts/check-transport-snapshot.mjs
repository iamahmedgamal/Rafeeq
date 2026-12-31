// Checks a transport price snapshot before it is committed: the index, the chunks, the dates and the coverage.
//
// Why this exists: the app builds its pickers from the index and loads a chunk only for the file the index names
// (src/data/transportPrices/README.md). An index that points at rows that are gone, or a chunk whose origin is not in
// the index, shows a date over prices that are not there - and the 2026-12-06 refresh shipped exactly that: 10 rows
// under الأقصر were in the data and could never be selected.
//
// It is also the floor against a bad read: a snapshot that came back with fewer rows than the one before it is a
// partial read, not a cheaper day, and it fails here instead of on the user's screen.
//
// Usage: node scripts/check-transport-snapshot.mjs [--against <git-ref>] [--bus-complete]
//   --against       compare the totals with the index at that ref and fail when the snapshot shrank.
//   --bus-complete  also fail when a bus day is not whole, naming how short it is and which origins did not
//                   come back. Off by default: the pre-publish gate keeps the rules it published under, and
//                   the daily pipeline runs this afterwards so a short day still gets its files written.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { sameInstant } from './transportWindows.mjs'
import { createHash } from 'node:crypto'
import { travelDayProblems } from './travelDayGuard.mjs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { compareDayCopies, readDayOf } from './dayRecords.mjs'
import { busCompletenessProblems } from './busCompleteness.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// TRANSPORT_INDEX lets a test point this check at a copy of the index and prove a contradictory file goes red. The
// chunk files belong to the index they describe - a snapshot is one document and the directory beside it - so the
// directory follows the index. With the default index that is public/data/transportPrices, exactly as before; with
// TRANSPORT_INDEX pointing at a copy, the copy is checked on its own terms instead of being mixed with this
// repository's files. 29 Dec 2026: two tests that point the check at an empty index were flooded with 254 orphan
// problems from the real directory, and the train rule they exist to prove was pushed off the end of the list
// (`and 236 more problems, see the log`), so they failed for a reason that had nothing to do with what they assert.
const INDEX = process.env.TRANSPORT_INDEX || 'public/data/transport-prices.index.json'
const INDEX_PATH = path.isAbsolute(INDEX) ? INDEX : path.join(root, INDEX)
const DIR = path.join(path.dirname(INDEX_PATH), 'transportPrices')
// Messages name the directory the way a reader of the repository knows it, not as an absolute runner path.
const DIR_LABEL = path.relative(root, DIR) || DIR
const problems = []
const fail = message => problems.push(message)
// --report turns every problem this check finds into a line and exits 0: it is the step that SAYS how short a day is,
// and a report that fails the run is not a report (main, 29 Dec 2026: «وظيفتها تقول النقص، مش تمنع. تخرج صفر دايمًا»).
// The gate that refuses a day is the same script without this flag.
const REPORT_ONLY = process.argv.includes('--report')
const die = code => process.exit(REPORT_ONLY ? 0 : code)
// --json prints the problems as one machine-readable line instead of annotations, so a caller can compare two runs
// of this check instead of reading prose. The publish gate uses it to judge the CHANGE against main (29 Dec 2026).
const JSON_OUT = process.argv.includes('--json')
const emitJson = (list) => { if (JSON_OUT) console.log(JSON.stringify({ problems: list })) }

const at = (file) => path.isAbsolute(file) ? file : path.join(root, file)
const readJson = file => JSON.parse(readFileSync(at(file), 'utf8'))
const sha256 = file => createHash('sha256').update(readFileSync(at(file))).digest('hex')

if (!existsSync(INDEX_PATH)) {
  console.error(`${INDEX} is missing`)
  process.exit(1)
}
const index = readJson(INDEX)
const sets = index?.meta?.sets || {}
// A day is described twice in this file - sets[day] for the web and meta.sets.*ByDate[day] for the native
// parser - and the two drifted until one of them was read as the truth and reported a defect that was not
// there (20 Dec 2026). The copies are one record: a differing key, a missing key or a day that only one copy
// holds is a failure, and the fix is scripts/sync-day-copies.mjs.
for (const problem of compareDayCopies(index)) fail(`MISMATCH ${problem}`)
for (const section of ['buses', 'trains']) {
  const set = sets[section]
  if (!set?.travelDate) fail(`meta.sets.${section}.travelDate is missing`)
  if (!set?.fetchedAt) fail(`meta.sets.${section}.fetchedAt is missing`)
  // A read can never happen after the day it is for: the fetch time is a moment (date, time, offset) and the travel
  // date is a day, so the comparison is against the START of that day. Reading D+1 in the evening is fine; reading a
  // day that has not begun is not.
  if (set?.travelDate && set?.fetchedAt && set.fetchedAt >= `${set.travelDate}T24:00`) fail(`meta.sets.${section}: fetched ${set.fetchedAt} after the travel date ${set.travelDate}`)
}

// ---- buses: every chunk the index names parses, each set adds up on its own, and no file sits in the directory
// without a set that points at it.
//
// Counted per SET, not per directory: the directory keeps every day that was ever read, so a whole-directory sum can
// only ever match one day's total. The first morning this job read two days, that comparison would have called a good
// snapshot broken - and the opposite mistake (a file nobody can select) is what the 6 Dec refresh shipped.
const busDir = path.join(DIR, 'bus')
let busRows = 0
const busOrigins = new Set()
const busDates = new Set(Array.isArray(index?.buses?.dates) ? index.buses.dates : [])
const busSets = index?.buses?.sets && !Array.isArray(index.buses.sets) ? index.buses.sets : {}


const listedBusFiles = new Set()
const rowsByDate = {}
if (!existsSync(busDir)) fail(`${DIR_LABEL}/bus is missing`)
else {
  for (const [date, set] of Object.entries(busSets)) {
    if (sameInstant(set)) fail(`the bus set for ${date} says it was read from ${set.readStartedAt} to the same instant, so the window is a copied timestamp and not a measured read`)
    // 28 Dec 2026: a day assembled by hand from a checkpoint carried the assembly moment in `fetchedAt`, a window that
    // pointed only at the previous day, and null at the index level - three fields, three stories about one day. The
    // window is measured from the sources map, so the check reads it from there too: the oldest mark is the start, no
    // mark may sit outside the window, and the read DATE is the day of the oldest read, never the assembly day.
    const marks = Object.values(index?.meta?.sources?.[date] || {})
      .map(mark => String((mark && mark.at) || ''))
      .filter(at => Number.isFinite(Date.parse(at)))
      .sort()
    if (marks.length) {
      if (String(set?.readStartedAt || '') !== marks[0]) fail(`the bus set for ${date} says it was read from ${set?.readStartedAt || '(nothing)'} but its oldest source answered at ${marks[0]}`)
      const newest = marks[marks.length - 1]
      if (!(Date.parse(String(set?.readFinishedAt || '')) >= Date.parse(newest))) fail(`the bus set for ${date} says it finished reading at ${set?.readFinishedAt || '(nothing)'}, before its newest source answered at ${newest}`)
      const readDay = readDayOf(marks[0])
      if (String(set?.fetchedAt || '') !== readDay) fail(`the bus set for ${date} dates its read ${set?.fetchedAt || '(nothing)'} but its oldest source answered on ${readDay}: the read date is the age of the oldest row, not the day the file was assembled`)
    }
    let setRows = 0
    for (const entry of Array.isArray(set?.origins) ? set.origins : []) {
      const file = String(entry?.file || '')
      if (!file) { fail(`the set for ${date} has an origin with no file`); continue }
      listedBusFiles.add(file)
      let rows
      try { rows = JSON.parse(readFileSync(path.join(busDir, file), 'utf8')) } catch { fail(`${file} does not parse`); continue }
      if (!Array.isArray(rows)) { fail(`${file} is not a list of rows`); continue }
      if (Number.isFinite(entry?.rows) && rows.length !== entry.rows) fail(`${file}: the index says ${entry.rows} rows and the file holds ${rows.length}`)
      // The digest is the only thing that ties the index to the bytes it ships, so a bus entry without one is a failure
      // and not a shrug: on 22 December the whole day reached the site with no sha256 on any of its 100 entries, and the
      // native sync gate reads an empty digest as "no digest" and falls back to a row count - which is how 96 of 200
      // files went out with the wrong bytes on 21 December. Checked against the file, not merely present.
      const wantDigest = String(entry?.sha256 || '')
      if (!wantDigest) fail(`${file}: the index carries no sha256, so nothing downstream can check the bytes it names`)
      else {
        const gotDigest = sha256(path.join(DIR, 'bus', file))
        if (gotDigest !== wantDigest) fail(`${file}: the index says sha256 ${wantDigest.slice(0, 12)}… and the file is ${gotDigest.slice(0, 12)}…`)
      }
      setRows += rows.length
      busRows += rows.length
      for (const row of rows) {
        if (row?.originAr) busOrigins.add(row.originAr)
        // The row carries the day it is for, and it has to be the day of the set that names it.
        if (row?.priceTravelDate && row.priceTravelDate !== date) fail(`${file} sits in the set for ${date} and its rows are dated ${row.priceTravelDate}`)
      }
    }
    rowsByDate[date] = setRows
    if (Number.isFinite(set?.total) && setRows !== set.total) fail(`the set for ${date} says ${set.total} rows and its files hold ${setRows}`)
    if (!busDates.has(date)) fail(`the set for ${date} is not in buses.dates, so nothing can select it`)
  }
  for (const file of readdirSync(busDir).filter(name => name.endsWith('.json'))) {
    if (!listedBusFiles.has(file)) fail(`${file} is in the directory and no set points at it, so its rows can never be picked`)
  }
}
// The bus side's completeness, when this run asked for it. Kept behind a flag so the pre-publish gate keeps the rules
// the snapshot was published under, and the daily pipeline can run it after the sync and operator steps have written
// their output: a short day is worth a red run, never a lost one.
const REQUIRE_BUS_COMPLETE = process.argv.includes('--bus-complete')
const READ_DAY = (() => { const at = process.argv.indexOf('--day'); return at > -1 ? String(process.argv[at + 1] || '') : '' })()
for (const problem of busCompletenessProblems(busSets, { require: REQUIRE_BUS_COMPLETE, baseline: index?.meta?.busesBaseline || null, requireDay: READ_DAY, network: index?.meta?.busesNetwork || null })) {
  // A WARNING line is a short day this run did not read: reported, never fatal (25 Dec 2026).
  if (problem.startsWith('WARNING ')) console.log('::warning::' + problem.slice(8))
  else fail(problem)
}

// The trains' half of the same rule (main, 28 Dec 2026: «اليوم مايتعلّمش كامل غير لما القطرين والباصات يخلصوا الاتنين …
// غياب ملف القطرات = اليوم ناقص»). A day the nightly read is publishing has to carry a train set that finished; a day
// with no set, or with a set the read recorded as `missing`, is not publishable as a whole day. Off by default because
// the pre-publish gate keeps the rules the snapshot was checked under, and only the daily pipeline asks for it.
const REQUIRE_TRAINS = (() => { const at = process.argv.indexOf('--require-trains'); return at > -1 ? String(process.argv[at + 1] || '') : '' })()
if (REQUIRE_TRAINS) {
  const set = index?.meta?.sets?.trainsByDate?.[REQUIRE_TRAINS] || null
  const read = index?.meta?.trainReads?.[REQUIRE_TRAINS] || null
  // 29 Dec 2026 (main): a day read on its own day has no train half and cannot have one - ENR refuses a same-day travel
  // date - so the record says `notApplicable` and the gate does not ask for it. The rule is about a read that could
  // have brought trains and did not, not about a half that never applied.
  if (read?.state === 'notApplicable') {
    // nothing to demand
  } else if (!set) {
    fail(`the day ${REQUIRE_TRAINS} has no train set: the train read did not finish, and a day with one half missing is not published whole`)
  } else if (read?.state === 'missing') {
    fail(`the train read for ${REQUIRE_TRAINS} is recorded as missing at ${read.at || 'an unrecorded time'}, so the day is not whole`)
  } else if (set.complete === false) {
    fail(`the train set for ${REQUIRE_TRAINS} says complete:false: the trains did not finish, and the day is published whole or not at all`)
  }
}

const summedSets = Object.values(busSets).reduce((n, set) => n + (Number(set?.total) || 0), 0)
if (Number.isFinite(index?.buses?.total) && summedSets !== index.buses.total) fail(`buses.total says ${index.buses.total} rows and the sets add up to ${summedSets}`)
if (busOrigins.size && Array.isArray(index?.buses?.origins) && index.buses.origins.length) {
  if (busOrigins.size !== index.buses.origins.length) fail(`the chunks carry ${busOrigins.size} origins and the index lists ${index.buses.origins.length}`)
}

// ---- trains: the header set names a file per origin, and each dated set in meta.sets.trainsByDate owns the files
// named for its day. Counted per set, never over the whole directory: the directory keeps every day ever read, so a
// whole-directory sum can only match one day's total - and the day it stops matching is the day the job works.
const trainDir = path.join(DIR, 'train')
let trainRows = 0
const trainOrigins = new Set()
const listedOrigins = new Set()
const trainsByDate = sets?.trainsByDate && typeof sets.trainsByDate === 'object' ? sets.trainsByDate : {}
const trainFilesSeen = new Set()
const trainStamp = date => String(date).slice(5).replace('-', '')
if (!existsSync(trainDir)) fail(`${DIR_LABEL}/train is missing`)
else {
  const listed = Array.isArray(index?.trains?.origins) ? index.trains.origins : []
  for (const entry of listed) {
    const rel = path.join(DIR, 'train', entry.file)
    if (!existsSync(rel)) { fail(`trains origin «${entry.origin}» names ${entry.file}, which is not there`); continue }
    listedOrigins.add(entry.origin)
    trainFilesSeen.add(entry.file)
    const digest = sha256(rel)
    if (entry.sha256 && digest !== entry.sha256) fail(`${entry.file}: sha256 is ${digest.slice(0, 12)}… and the index says ${String(entry.sha256).slice(0, 12)}…`)
    let rows
    try { rows = JSON.parse(readFileSync(rel, 'utf8')) } catch { fail(`${entry.file} does not parse`); continue }
    if (!Array.isArray(rows)) { fail(`${entry.file} is not a list of rows`); continue }
    if (Number.isFinite(entry.rows) && rows.length !== entry.rows) fail(`${entry.file}: the index says ${entry.rows} rows and the file holds ${rows.length}`)
    trainRows += rows.length
    for (const row of rows) if (row?.originAr) trainOrigins.add(row.originAr)
  }
  for (const origin of trainOrigins) if (!listedOrigins.has(origin)) fail(`trains: «${origin}» appears in a chunk and not in the index, so its rows can never be picked`)

  // One dated set at a time. Its files are the ones named for its day: train-1221-01.json and its siblings.
  // Every dated set names its own files: a reader never derives a file name from a date, and a day that came back
  // with one station fewer says so in its own list instead of quietly showing less.
  for (const [date, set] of Object.entries(trainsByDate)) {
    if (sameInstant(set)) fail(`the train set for ${date} says it was read from ${set.readStartedAt} to the same instant, so the window is a copied timestamp and not a measured read`)
    const listedFiles = Array.isArray(set?.files) ? set.files : []
    if (!listedFiles.length) { fail(`the train set for ${date} names no files`); continue }
    let setRows = 0
    for (const entry of listedFiles) {
      const file = String(entry?.name || '')
      if (!file) { fail(`the train set for ${date} has a file entry with no name`); continue }
      trainFilesSeen.add(file)
      if (!existsSync(path.join(trainDir, file))) { fail(`the train set for ${date} names ${file}, which is not there`); continue }
      let rows
      try { rows = JSON.parse(readFileSync(path.join(trainDir, file), 'utf8')) } catch { fail(`${file} does not parse`); continue }
      if (!Array.isArray(rows)) { fail(`${file} is not a list of rows`); continue }
      if (Number.isFinite(entry?.rows) && rows.length !== entry.rows) fail(`${file}: the set says ${entry.rows} rows and the file holds ${rows.length}`)
      const digest = sha256(path.join(DIR, 'train', file))
      if (entry?.sha256 && digest !== entry.sha256) fail(`${file}: sha256 is ${digest.slice(0, 12)}… and the set says ${String(entry.sha256).slice(0, 12)}…`)
      setRows += rows.length
      for (const row of rows) {
        if (row?.priceTravelDate && row.priceTravelDate !== date) fail(`${file} sits in the set for ${date} and its rows are dated ${row.priceTravelDate}`)
      }
    }
    if (Number.isFinite(set?.rows) && setRows !== set.rows) fail(`the train set for ${date} says ${set.rows} rows and its files hold ${setRows}`)
    if (set?.fetchedAt && set.fetchedAt >= `${date}T24:00`) fail(`the train set for ${date} was fetched at ${set.fetchedAt}, which is after the day it is for`)
    if (typeof set?.complete !== 'boolean') fail(`the train set for ${date} does not say whether it is complete`)
    if (Array.isArray(index?.trains?.dates) && !index.trains.dates.includes(date)) fail(`the train set for ${date} is not in trains.dates, so nothing can select it`)
  }
  for (const file of readdirSync(trainDir).filter(name => name.endsWith('.json'))) {
    if (!trainFilesSeen.has(file)) fail(`${file} is in the train directory and no set points at it, so its rows can never be picked`)
  }
}
// trains.total means every row the file carries, summed over its dated sets - the same meaning buses.total has. A day's
// own count is sets[day].rows (unified 20 Dec 2026: it used to be the header day alone).
if (Number.isFinite(index?.trains?.total)) {
  const allTrainRows = Object.values(index?.meta?.sets?.trainsByDate || {}).reduce((n, set) => n + (Number(set?.rows) || 0), 0)
  if (allTrainRows !== index.trains.total) fail(`trains.total says ${index.trains.total} rows and the dated sets add up to ${allTrainRows}`)
}
if (Array.isArray(index?.trains?.dates) && sets?.trains?.travelDate && !index.trains.dates.includes(sets.trains.travelDate)) fail(`trains.dates does not include the travel date ${sets.trains.travelDate}`)

// ---- the header must name a day the index carries, and the same day the section opens on. The native index of
// 20 Dec 2026 carried five bus dates and named 2026-12-07 - the oldest and the smallest - so the screen opened on a
// twelve-day-old day while newer rows sat in the same file. The header used to be checked against the WIDEST day
// instead, which on 25 Dec 2026 made it name 26 December while the trains section and the app opened on the 25th:
// two answers to one question (main, 25 Dec 2026 - one function decides the day for both). The rule now: the header
// and the day the section opens on are the same day, or the index is contradictory.
if (busDates.size && sets?.buses?.travelDate) {
  const header = sets.buses.travelDate
  if (!busDates.has(header)) fail(`meta.sets.buses names ${header}, which is not one of the bus dates in the index`)
  const openDay = String(index?.meta?.travelDateBuses || '')
  if (openDay && busDates.has(openDay) && header !== openDay) {
    fail(`meta.sets.buses names ${header} while the bus section opens on ${openDay}`)
  }
}

// ---- the floor: fewer rows than the snapshot before this one is a partial read, not a smaller day.
const againstAt = process.argv.indexOf('--against')
if (againstAt > -1 && process.argv[againstAt + 1]) {
  const ref = process.argv[againstAt + 1]
  try {
    const previous = JSON.parse(execFileSync('git', ['show', `${ref}:${INDEX}`], { cwd: root, encoding: 'utf8' }))
    // Per DATE, not in aggregate. The snapshot gains a day every run, and a day read on its own day legitimately holds
    // fewer rows than the day before it (ENR sells seats, so the nearest day is the emptiest one). Comparing totals
    // across days would refuse a good read on the first morning it ran; comparing a date with itself is the rule that
    // actually catches a partial read.
    const beforeSets = previous?.buses?.sets && !Array.isArray(previous.buses.sets) ? previous.buses.sets : {}
    for (const [date, rows] of Object.entries(rowsByDate)) {
      const before = Number(beforeSets?.[date]?.total)
      if (Number.isFinite(before) && rows < before) fail(`buses ${date}: the snapshot holds ${rows} rows and ${ref} held ${before} for the same day - a read that came back smaller is partial, not a cheaper day`)
    }
    // The trains, per dated set, for the same reason as the buses.
    const beforeTrainSets = previous?.meta?.sets?.trainsByDate && typeof previous.meta.sets.trainsByDate === 'object' ? previous.meta.sets.trainsByDate : {}
    for (const [date, set] of Object.entries(trainsByDate)) {
      const before = Number(beforeTrainSets?.[date]?.rows)
      const now = Number(set?.rows) || 0
      if (Number.isFinite(before) && now < before) fail(`trains ${date}: the snapshot holds ${now} rows and ${ref} held ${before} for the same day - a read that came back smaller is partial, not a cheaper day`)
    }
  } catch {
    fail(`could not read ${INDEX} at ${ref} to compare against`)
  }
}

const summary = { buses: { rows: busRows, origins: busOrigins.size }, trains: { headerRows: trainRows, origins: listedOrigins.size, dated: Object.fromEntries(Object.entries(trainsByDate).map(([d, s]) => [d, Number(s?.rows) || 0])) }, sets: { buses: sets?.buses?.travelDate, trains: sets?.trains?.travelDate } }
if (problems.length) {
  emitJson(problems)
  // `::error::` and not a bare line on stderr: a step that exits 1 with no annotation tells the Actions tab only that
  // something failed. On 29 Dec 2026 `transport-open-day` run 52438456242 failed and the run page carried no reason at
  // all (main: «فشل بلا سبب أسوأ من فشل»). One annotation per problem, capped so a 262-problem day does not drown the
  // log, plus the first ten lines as ordinary output for whoever reads it in full.
  console.error(`transport snapshot check FAILED (${problems.length}):`)
  for (const problem of problems.slice(0, 20)) console.error(`::error title=transport snapshot::${problem}`)
  if (problems.length > 20) console.error(`::error title=transport snapshot::and ${problems.length - 20} more problems, see the log`)
  for (const problem of problems) console.error(' - ' + problem)
  console.error(JSON.stringify(summary))
  die(1)
}
// 21 Dec 2026: the scalar pair and the set header named two different days, and nothing compared them - a field with
// no reader has no guard.
//
// 22 Dec 2026: they are not the same fact, and demanding they be equal is what made the section open on tomorrow. The
// header names the day its file list belongs to (the widest); the scalar names the day the section opens on, which the
// file's own sentence says is today when the index holds today. So the guard is the two things that are actually true:
// the scalar names a day the index holds, and when the index holds today the scalar is today.
const indexFile = readJson(INDEX_PATH)
const busHeaderDay = indexFile?.meta?.sets?.buses?.travelDate
const heldBusDays = Array.isArray(indexFile?.buses?.dates) ? indexFile.buses.dates : []
const defaultBusDay = String(indexFile?.meta?.travelDateBuses || '')
const defaultTrainDay = String(indexFile?.meta?.travelDateTrains || '')
const todayHere0 = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const dayProblems = travelDayProblems({
  heldBusDays,
  defaultBusDay,
  heldTrainDays: Object.keys(indexFile?.meta?.sets?.trainsByDate || {}),
  defaultTrainDay,
  today: todayHere0
})
if (dayProblems.length) {
  emitJson([...problems, ...dayProblems])
  for (const problem of dayProblems) {
    const line = problem + (problem.startsWith('buses') ? `; the header day is ${busHeaderDay}` : '')
    console.error(`::error title=transport day::${line}`)
    console.error(line)
  }
  die(1)
}
// A bus day with no train day of its own. The trains are read by a separate path, so a day of buses arriving first is
// normal - but it is not silent: the section then shows tomorrow's buses beside yesterday's trains, and on 22 December
// that passed as a green check. The screen has its own line for it (priceDatesFor compares the two days on screen);
// this is the same fact printed where the run is watched.
const trainDaysHeld = Object.keys(indexFile?.meta?.sets?.trainsByDate || {}).sort()
for (const day of heldBusDays) {
  if (!trainDaysHeld.includes(day)) {
    console.log(`::warning::buses are held for ${day} and no train set is (trains: ${trainDaysHeld.join(', ') || 'none'}); the buses section will show that day beside a train day that is older`)
  }
}


emitJson([])
console.log('transport snapshot ok ' + JSON.stringify(summary))
