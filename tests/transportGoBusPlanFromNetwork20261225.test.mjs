// The Go Bus reader walks the operator's network, never a list of names in the code.
//
// 25 Dec 2026: the ad-hoc reader that filled the day used a hardcoded list of 26 station names, so the thirteen stations
// outside it were never asked - one of them (اسيوط الهلالي, id 146) turned out to have trips, and the day was reported
// as "stations with no trips" when the truth was "stations nobody asked". A plan written by hand goes stale the first
// time the operator adds or renames a station, and nothing notices. The plan must come from the network read in the
// same run, and the count must be the network the index publishes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gobusStations } from '../scripts/transport-fetch.mjs'

const source = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
const gobus = source.slice(source.indexOf('export async function fetchGoBus'), source.indexOf('export function', source.indexOf('export async function fetchGoBus') + 10))

test('the Go Bus origins come from the network read in the same run', () => {
  assert.match(gobus, /const uniq = gobusStations\(net\.json\)/, 'the reader does not parse the network it read')
  // The plan is still the network read in this run. Since 26 Dec 2026 a targeted pass narrows it with
  // filterGoBusOrigins(...) around the same uniq.filter((s) => s.from) - the filter picks FROM the network, it never
  // replaces it, and the assert's substance (no hand-written list, the source is the answer) is unchanged.
  assert.match(gobus, /const fromStations = (?:filterGoBusOrigins\()?uniq\.filter\(\(s\) => s\.from\)/, 'the origins are not the network\'s sellable-from stations')
  assert.match(gobus, /const toStations = uniq\.filter\(\(s\) => s\.to\)/, 'the destinations are not the network\'s sellable-to stations')
})

test('there is no hand-written station list in the Go Bus plan', () => {
  // A literal array of station names is the shape the ad-hoc reader had. Any such list in this function is the bug.
  const literals = gobus.match(/\[\s*['"][^'"]+['"]\s*,\s*['"][^'"]+['"]/g) || []
  assert.deepEqual(literals, [], 'a station list is written in the code again')
  assert.doesNotMatch(gobus, /MISSING|STATION_NAMES|stationsToRead/, 'a fixed plan list is back in the reader')
})

test('every sellable station in the network is in the plan, and the unsellable ones are not', () => {
  const network = [
    { TripRegion_Code: 1, TripRegion_NameA: 'القاهرة', Stations: [
      { Code: 1, NameA: 'رمسيس', NameE: 'Ramses', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
      { Code: 2, NameA: 'التحرير', NameE: 'Tahrir', IsShowFromWeb_Cust_From: false, IsShowFromWeb_Cust_To: true },
    ] },
    { TripRegion_Code: 2, TripRegion_NameA: 'البحر الأحمر', Stations: [
      { Code: 3, NameA: 'الغردقة', NameE: 'Hurghada', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
      { Code: 4, NameA: 'اسيوط الهلالي', NameE: 'Asyut Hilali', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: false },
    ] },
  ]
  const stations = gobusStations(network)
  const from = stations.filter(s => s.from).map(s => s.nameAr)
  const to = stations.filter(s => s.to).map(s => s.nameAr)
  assert.deepEqual(from.sort(), ['اسيوط الهلالي', 'الغردقة', 'رمسيس'].sort(), 'a sellable-from station was dropped from the plan')
  assert.deepEqual(to.sort(), ['التحرير', 'الغردقة', 'رمسيس'].sort())
})

test('the reader paces itself, and a refused pair is deferred and asked again instead of ending the read', () => {
  // 28 Dec 2026 changed the second half of this test by decision, not by drift: the breaker used to throw and end the
  // read on a refusal, and the same pair answered HTTP 200 in 0.82 s ten minutes later. main: «الرفض يتعاد مش يوقف …
  // رن بيموت على شباك بيضيّع اليوم كله». The pace is still held here; the deferral has its own test in
  // tests/transportRefusalRetriesInRun20261228.test.mjs, which runs the pass against a refusing source.
  assert.match(gobus, /await sleep\(paceMs\(\)\)/, 'no pace between requests')
  assert.match(gobus, /getJsonOrStop\(src\.trips/, 'the pair still goes through the stopping reader')
  assert.match(gobus, /deferStatuses: \[429, 503\]/, 'a window is handed back to the pass instead of ending it')
  assert.match(gobus, /gobusRetryWaits\(\)/, 'and the deferred pairs come back on a clock')
})
