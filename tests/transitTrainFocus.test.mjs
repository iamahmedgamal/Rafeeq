import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const samples = readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

// The trains tab is a recorded station pair now, not a searchable train list. A station picked in the global
// search therefore becomes the boarding station of that pair; the free-text train query it used to fill has
// no field left, and the state behind it went with the list.
test('a train station from the global search lands on the trains tab as a boarding station', () => {
  assert.ok(transit.includes("const [trainFocusQ,setTrainFocusQ]=useState('')"), 'the tab keeps the searched station')
  assert.ok(transit.includes("if(focus.sub==='trains'&&focus.query)setTrainFocusQ(focus.query)"), 'the deep link sets it')
  assert.ok(!transit.includes('setTrainQ'), 'the train list state is gone with the train list')
  assert.ok(transit.includes('focusStation={trainFocusQ}'), 'the panel receives the searched station')
  assert.ok(samples.includes("focusStation=''"), 'the panel accepts a station from outside')
  assert.ok(samples.includes('pickFrom(origin)'), 'a station with recorded trips becomes the boarding station')
  assert.ok(samples.includes('pickTo(destination)'), 'a station that is only a destination becomes the alighting station')
})
