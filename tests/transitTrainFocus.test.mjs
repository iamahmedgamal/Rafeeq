import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

// The trains tab is a recorded station pair now, not a searchable train list. A station picked in the global
// search therefore becomes the boarding station of that pair; the free-text train query it used to fill has
// no field left, and the state behind it went with the list.
test('a train station from the global search lands on the trains tab as a boarding station', () => {
  // The searched station is now read on the first render, so an unknown one can be reported straight away.
  assert.ok(transit.includes("const [trainFocusQ,setTrainFocusQ]=useState(()=>focus?.sub==='trains'&&focus.query?focus.query:'')"), 'the tab keeps the searched station from the first render')
  assert.ok(transit.includes("if(focus.sub==='trains'&&focus.query)setTrainFocusQ(focus.query)"), 'the deep link sets it')
  assert.ok(!transit.includes('setTrainQ'), 'the train list state is gone with the train list')
  // The station now lands in the tab's one search box, which every list reads, instead of being handed to one
  // panel that could then disagree with the other.
  assert.ok(transit.includes('setTrainRoute(cur=>cur.from===focusStation.ar?cur:{...cur,from:focusStation.ar})'), 'the searched station becomes the boarding station of the shared route')
  assert.ok(transit.includes('enrStationId(focusStationName)'), 'and it is resolved to a station the booking engine knows')
  assert.equal(transit.includes('focusStation={trainFocusQ}'), false, 'no list takes the station on its own any more')
})
