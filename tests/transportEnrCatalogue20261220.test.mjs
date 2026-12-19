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
  assert.match(wrapper, /HEAD:refs\/heads\/transport-data/, 'a checkpoint is never pushed')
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
