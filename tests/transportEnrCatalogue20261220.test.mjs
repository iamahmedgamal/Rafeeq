// The train side of the transport read: 39 origins to walk, 903 stations to name, and D+1.
//
// Ahmed, 20 Dec 2026, on the transport agent's measurements: ENR offers a train only while it still has seats, so a
// day read on the day itself has already lost every sold-out departure (16 pairs: 90 trips today, 186 tomorrow). And
// the journey's route was collapsing to from/to because the station catalogue used to name it held 39 stations, not
// the 903 the endpoint carries - the search screen reads stopsAr in order, so a two-stop path is a wrong answer.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { arabicName, journeyStops } from '../scripts/transport-fetch.mjs'
import { cairoTomorrow } from '../scripts/transport-date.mjs'
import { priceSets, refreshStopped, indexRefreshStopped } from '../src/utils/transportPriceDates.js'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
const nameOf = new Map([['1', 'القاهرة'], ['2', 'الجيزة'], ['3', 'أسيوط'], ['4', 'سوهاج']])

test('the journey keeps every stop, in order, in Arabic', () => {
  const trip = { steps: [{ sequenceNumber: 0, route: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }] }] }
  assert.deepEqual(journeyStops(trip, nameOf), ['القاهرة', 'الجيزة', 'أسيوط', 'سوهاج'])
  // A station the catalogue does not know keeps its id: a visible gap beats a path that looks complete.
  assert.deepEqual(journeyStops({ steps: [{ route: [{ id: '1' }, { id: 'zz' }] }] }, nameOf), ['القاهرة', 'zz'])
  // Steps are read in sequence order, and a repeated name at a join is not printed twice.
  const two = { steps: [{ sequenceNumber: 1, route: [{ id: '3' }, { id: '4' }] }, { sequenceNumber: 0, route: [{ id: '1' }, { id: '3' }] }] }
  assert.deepEqual(journeyStops(two, nameOf), ['القاهرة', 'أسيوط', 'سوهاج'])
  assert.deepEqual(journeyStops({}, nameOf), [])
})

test('a station is named in Arabic from whichever field carries it', () => {
  assert.equal(arabicName({ localizationMap: { ar: 'المنيا' } }), 'المنيا')
  assert.equal(arabicName({ localization: { ar: 'سوهاج' } }), 'سوهاج')
  assert.equal(arabicName({ name: 'ASYUT' }), '')
})

test('the pair loop walks 39 origins and the catalogue names the stops', () => {
  const script = read('scripts/transport-fetch.mjs')
  // The origins are the ?type=0 list: 39 stations, 1,482 pairs. The catalogue is unfiltered and is never walked.
  assert.match(script, /origins: "https:\/\/obs\.enr\.gov\.eg\/api\/v1\/serviceTripPoints\/obsStations\?type=0"/)
  assert.match(script, /catalogue: "https:\/\/obs\.enr\.gov\.eg\/api\/v1\/serviceTripPoints\/obsStations"/)
  assert.match(script, /skip_places_information=false/, 'the answer still drops the journey stops')
  assert.match(script, /for \(const a of active\)/, 'the pair loop no longer walks the origins list')
})

test('the read is for tomorrow in Cairo, and every checkpoint is committed to the branch', async () => {
  const tomorrow = cairoTomorrow()
  const cairoToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  assert.match(tomorrow, /^\d{4}-\d{2}-\d{2}$/)
  const diff = (Date.parse(tomorrow + 'T00:00:00Z') - Date.parse(cairoToday + 'T00:00:00Z')) / 86400000
  assert.equal(diff, 1, `read date ${tomorrow} is not the day after ${cairoToday}`)
  const wrapper = read('scripts/refresh-transport-prices.mjs')
  assert.match(wrapper, /RAFEEQ_CHECKPOINT_FILE/, 'the read does not announce its checkpoints')
  // 29 Dec 2026: the commit and its push moved into scripts/checkpointCommit.mjs so a test can call them - the keep of
  // main's days was called with an identifier that does not exist and the catch turned it into a warning. The rule is
  // unchanged: a checkpoint goes to the branch, and the read hands it the day it is for.
  const checkpoint = read('scripts/checkpointCommit.mjs')
  assert.match(checkpoint, /HEAD:refs\/heads\/transport-data/, 'a checkpoint is pushed to the branch')
  assert.match(wrapper, /commitCheckpointOnBranch\(\{ root, readDay: date \}\)/, 'and the read hands it the day it is for')
  assert.match(wrapper, /setInterval/, 'nothing watches the checkpoints while the read runs')
  // The job still refuses a partial day: no cap is passed to the read.
  assert.doesNotMatch(wrapper, /'--limit', '400'/)
})

test('the snapshot check counts each set on its own and floors each date against itself', () => {
  const checker = read('scripts/check-transport-snapshot.mjs')
  assert.match(checker, /for \(const \[date, set\] of Object\.entries\(busSets\)\)/, 'the buses are still counted over the whole directory')
  assert.match(checker, /no set points at it/, 'a file nobody can select is not reported')
  assert.match(checker, /for the same day - a read that came back smaller is partial/, 'the floor is not per date')
})

test('the trains are left alone while the index carries the per-date shape', async () => {
  const { mkdtemp, readFile, readdir, writeFile, mkdir } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { writeWebShape } = await import('../scripts/transport-fetch.mjs')
  const dir = await mkdtemp(join(tmpdir(), 'rafeeq-trains-'))
  await mkdir(join(dir, 'transportPrices', 'train'), { recursive: true })
  const seeded = {
    meta: { sets: { trains: { travelDate: '2026-12-19', fetchedAt: '2026-12-18' }, trainsByDate: { '2026-12-19': { rows: 19876 } } } },
    trains: { total: 19876, origins: [], dates: ['2026-12-19'] },
    buses: { dates: [], total: 0, sets: {} },
  }
  await writeFile(join(dir, 'transport-prices.index.json'), JSON.stringify(seeded), 'utf8')
  const row = { id: 'x', operator: 'ENR', originAr: 'القاهرة', destinationAr: 'أسوان', priceTravelDate: '2026-12-21' }
  const out = await writeWebShape(dir, 'train', '2026-12-21', [row], '2026-12-20', { key: 'enr', rows: 1 })
  assert.match(out.skipped, /per-train row/, 'the writer claims it wrote trains it cannot shape')
  assert.deepEqual(await readdir(join(dir, 'transportPrices', 'train')), [], 'chunk files were written for a set that will not be recorded')
  const after = JSON.parse(await readFile(join(dir, 'transport-prices.index.json'), 'utf8'))
  assert.deepEqual(Object.keys(after.meta.sets.trainsByDate), ['2026-12-19'], 'the dated sets were rewritten')
})

test('the patched snapshot carries the dated train sets the index keeps, and every row is a train', () => {
  const index = JSON.parse(read('public/data/transport-prices.index.json'))
  const byDate = index?.meta?.sets?.trainsByDate || {}
  // 22 Dec 2026: the index carries more than one day, so a day inside it that has passed is normal. What proves the
  // refresh is alive is the NEWEST day it carries; that one in the past means nothing has been read since.
  const days = Object.keys(byDate).sort()
  assert.ok(days.length >= 1, 'no dated train sets')
  // 29 Dec 2026: the rule used to be "the newest day is older than today", which fires every night between midnight
  // and the 02:35 Cairo read - this test went red at 00:50 with the newest day 28 and today 29, on a healthy file. The
  // question is whether the read that was due has happened, so the index answers from its own readFinishedAt.
  // `now` is pinned to an hour after the file's own read, not to the wall clock. The rule being tested is "a read
  // that landed inside its grace window is not a stopped refresh"; whether the committed file is fresh TODAY is a
  // question for the deploy check, and asking it here made this test fail at 03:37Z on 29 Dec 2026 for a file that
  // had simply aged - a test that goes red with the clock is a trap for whoever runs main tomorrow.
  const readAt = Date.parse(index?.meta?.readFinishedAt || '')
  const now = Number.isFinite(readAt) ? readAt + 60 * 60 * 1000 : Date.parse('2026-12-21T12:00:00.000Z')
  assert.equal(indexRefreshStopped(index, now), false, `the last finished read is ${index?.meta?.readFinishedAt}: the refresh has stopped`)
  // The day is the newest one the index carries, not a hardcoded 21 December: on 22 December the index dropped the
  // 21st (a passed day goes with its files) and this test failed on a missing key rather than on anything wrong with
  // the trains. Its rows were 19924 that day; what matters is that the set has rows and that they are train rows.
  const newestDay = days[days.length - 1]
  assert.ok(Number(byDate[newestDay].rows) > 0, `the newest dated train set (${newestDay}) holds no rows`)
  // total means every row the file carries, summed over its dated sets (unified with buses.total on 20 Dec 2026).
  assert.equal(index.trains.total, Object.values(byDate).reduce((n, set) => n + (Number(set.rows) || 0), 0))
  const firstFile = (byDate[newestDay].files || [])[0]
  assert.ok(firstFile && firstFile.name, `the newest dated train set (${newestDay}) names no file`)
  const rows = JSON.parse(read('public/data/transportPrices/train/' + firstFile.name))
  for (const key of ['trainNumber', 'departAr', 'arriveAr', 'durationMinutes', 'trainTypeAr', 'seatsAvailable', 'stopsAr']) {
    assert.ok(key in rows[0], `a train row has no ${key}`)
  }
  const checker = read('scripts/check-transport-snapshot.mjs')
  assert.match(checker, /for \(const \[date, set\] of Object\.entries\(trainsByDate\)\)/, 'the trains are not counted per dated set')
  assert.match(checker, /no set points at it/, 'a train file nobody can select is not reported')
})

test('every dated train set names its own files, and the numbers add up', () => {
  const index = JSON.parse(read('public/data/transport-prices.index.json'))
  const byDate = index?.meta?.sets?.trainsByDate || {}
  for (const [date, set] of Object.entries(byDate)) {
    assert.ok(Array.isArray(set.files) && set.files.length, `the train set for ${date} names no files`)
    const sum = set.files.reduce((n, f) => n + (Number(f.rows) || 0), 0)
    assert.equal(sum, set.rows, `the files for ${date} do not add up to its rows`)
    for (const file of set.files) {
      assert.match(file.name, /^train-[\w-]+\.json$/)
      assert.match(file.sha256, /^[0-9a-f]{64}$/, `${file.name} has no sha256`)
      // The station has to travel with the file: nothing may work it out from the file name.
      assert.ok(file.originAr, `${file.name} does not say which station it is for`)
      assert.ok(file.origin, `${file.name} does not carry the operator's spelling`)
    }
  }
  // A reader must not have to derive a name: the set for a later day lists files named for that day. The day is the
  // newest the index carries, for the same reason as above - pinning it to the 21st made the test fail the day the
  // index dropped the 21st, which says nothing about the files.
  const newest = Object.keys(byDate).sort().at(-1)
  const stamp = newest.slice(5).replace('-', '')
  const later = byDate[newest]
  assert.ok(later.files.every(f => f.name.startsWith(`train-${stamp}-`)), `a file in the ${newest} set is not named for that day`)
  const checker = read('scripts/check-transport-snapshot.mjs')
  assert.match(checker, /const listedFiles = Array\.isArray\(set\?\.files\)/, 'the checker does not read the file list')
  assert.match(checker, /names no files/, 'a dated set with no file list is not reported')
})

test('a written set records when its read started and when it finished', async () => {
  const { mkdtemp, readFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { writeWebShape } = await import('../scripts/transport-fetch.mjs')
  const dir = await mkdtemp(join(tmpdir(), 'rafeeq-clock-'))
  // The day has to be one the index may still carry. It was hardcoded to 2026-12-21, and on 22 December that became a
  // past day: writeWebShape prunes it (prunePastDays, then pruneChunkFiles), so the set was gone before the assertion
  // could read it and the test failed on a missing key rather than on a wrong clock. Tomorrow in Cairo is always a day
  // the index carries, so the fixture cannot go stale again.
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + 86400000))
  const readDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const row = { id: 'b1', operator: 'gobus', originAr: 'الجيزة', destinationAr: 'المنصورة', priceTravelDate: day, priceFetchedAt: `${readDay}T01:21:12+02:00` }
  await writeWebShape(dir, 'bus', day, [row], `${readDay}T01:21:12+02:00`, { key: 'gobus', rows: 1, finished: false })
  const midway = JSON.parse(await readFile(join(dir, 'transport-prices.index.json'), 'utf8'))
  const set = midway.buses.sets[day]
  assert.match(set.readStartedAt, /^\d{4}-\d{2}-\d{2}T/, 'the set does not say when the read started')
  // The assertion used to demand `undefined`. It changed on 20 Dec 2026, when a day's two descriptions became one
  // record with a fixed key set: a key that is not known yet is carried empty, not left out, because a missing key
  // is what let trains.sets[day] be read as a day with no `complete`. The question is unchanged - a checkpoint in
  // the middle of a read must not claim the read finished - so it is asked of the value, which is what readers use.
  assert.ok(!set.readFinishedAt, 'a checkpoint in the middle of a read claims the read finished')
  // The finish is the moment the flush finished, not the readAt it is handed: readAt is the moment the process started,
  // and writing it as the finish is what made the 22 December set claim a window of zero length.
  await writeWebShape(dir, 'bus', day, [row], `${readDay}T01:39:14+02:00`, { key: 'gobus', rows: 1, finished: true, finishedAt: `${readDay}T02:41:03+02:00` })
  const done = JSON.parse(await readFile(join(dir, 'transport-prices.index.json'), 'utf8'))
  assert.equal(done.buses.sets[day].readFinishedAt, `${readDay}T02:41:03+02:00`, 'the finish is not the moment the flush finished')
  assert.notEqual(done.buses.sets[day].readFinishedAt, `${readDay}T01:39:14+02:00`, 'the finish is the readAt, which is the start')
  // The start is the earliest one, not the last write's clock.
  assert.equal(done.buses.sets[day].readStartedAt, set.readStartedAt)
})

test('the daily job reads the buses, leaves the trains to their own path, and a source that answers is not read as empty', () => {
  const wrapper = read('scripts/refresh-transport-prices.mjs')
  // This assertion used to ask the opposite. It changed on 20 Dec 2026, when run 50558026410 spent 70+ minutes reading
  // ENR while meta.sets.trainsByDate existed: writeWebShape refuses this script's train rows in that case, so the read
  // was work thrown away and nearly hit the job's ceiling. The trains have their own path; the daily job is the buses.
  assert.match(wrapper, /if \(flag\('trains'\)\) args\.push\('--trains'\)/, 'the trains cannot be asked for at all')
  assert.match(wrapper, /القطارات بتتقرأ من مسار منفصل/, 'the log does not say where the trains come from')
  const script = read('scripts/transport-fetch.mjs')
  // The operators renamed their fields: reading the old names produced zero rows from endpoints that were answering.
  assert.match(script, /node\.Code \?\? node\.Station_Id/, 'the Go Bus regions walker still looks for the old station names')
  assert.match(script, /node\.NameA \?\? node\.Station_Name/, 'the Go Bus regions walker still looks for the old station names')
  // 20 Dec 2026: every trip's boarding_stop_name and alighting_stop_name are null, and the per-trip names were what the
  // reader asked for - so High Jet wrote nothing while its own API was answering. The names come from the route
  // endpoint's stop list (route_stop_id -> stop_name) and the fares from the fare bands, with base_price as the
  // whole-route fare. Measured live that day: trips.php answered 200 with scheduled trips on 20 and 21 December.
  assert.match(script, /src\.routes/, 'High Jet stop names are read from the route endpoint')
  assert.match(script, /boarding_route_stop_ids/, 'High Jet rows are built from the fare bands')
  assert.match(script, /t\.base_price/, 'the whole-route fare is the base price')
})

test('a bus day is complete or it is not, by the same rule as the trains', async () => {
  const index = JSON.parse(read('public/data/transport-prices.index.json'))
  const sets = Object.entries(index.buses.sets || {})
  assert.ok(sets.length, 'the index carries no bus sets')
  const widest = Math.max(...sets.map(([, s]) => Number(s.total) || 0))
  // 20 Dec 2026: the share alone is not the rule. Blue Bus reports three origins, so the day it is absent from still
  // clears 90% of the widest day and was published as a whole day (19 December). A day is complete when it holds the
  // share AND carries every operator that appears on any day of the window - Ahmed's ruling that day, and the reason
  // 19 December now reads incomplete.
  // The expected list is written in scripts/busOperators.mjs, outside the days it judges: a company absent from every
  // day would never appear in a list taken from those days (Ahmed, 20 Dec 2026).
  const { expectedBusOperators } = await import('../scripts/busOperators.mjs')
  const { markBusDayComplete } = await import('../scripts/transport-fetch.mjs')
  // 25 Dec 2026: the rule moved from "the widest day in the window" to the operators' own networks (main). The share
  // is no longer the whole test: a day is whole when every operator reached its own sellable-station count, so this
  // check now asks the rule itself rather than restating the old formula (which is what let 25 December pass at 41
  // Go Bus origins against 52 the day before).
  const copy = JSON.parse(JSON.stringify(index.buses.sets))
  markBusDayComplete(copy, expectedBusOperators(), index.meta?.busesBaseline || null, { network: index.meta?.busesNetwork?.operators || null })
  for (const [date, set] of sets) {
    assert.equal(typeof set.complete, 'boolean', `the bus set for ${date} does not say whether it is complete`)
    assert.equal(set.complete, copy[date].complete === true, `the bus set for ${date} is flagged wrongly`)
  }
  // The section opens on today whether today is whole or not: it is the day the person is standing in, and the line
  // under the picker says the numbers move. It must never open on a day that is not in the index.
  const picked = priceSets(index)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  assert.ok(index.buses.dates.includes(picked.buses.date), 'the bus section opens on a day the index carries')
  if (index.buses.dates.includes(today)) assert.equal(picked.buses.date, today, 'the bus section opens on today')
})

test('a source that answers with no rows keeps the rows the index already has', () => {
  const script = read('scripts/transport-fetch.mjs')
  assert.match(script, /keptPrevious: true/, 'a zero-row source is reported as an empty day')
  assert.match(script, /the rows already in the index are left as they are/, 'the report does not say the old rows were kept')
  // And nothing is written for it: a zero-row source never reaches the writer, so its files and its origins stay.
  assert.match(script, /if \(c\.rows\.length === 0\) continue/)
})
