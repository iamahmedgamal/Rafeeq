import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the trains tab shows one price presentation', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('TransportPrices kind="train"'), false, 'the second price block is gone from the trains tab')
  assert.match(t, /TransportPrices kind="bus"/, 'the bus tab keeps its own')
})

test('one booking link, in the recorded block', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.equal((s.match(/BOOKING_URL/g) || []).length, 2, 'the constant and the one button that uses it')
  assert.equal(s.includes('href={evidence.source}'), false, 'the second link out to the same site is gone')
})

test('the dead train list state went with the list', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('filteredTrains'), false)
  assert.equal(t.includes('trainFrom'), false)
  assert.equal(t.includes('trainQ'), false)
  assert.equal(t.includes("from '../utils/enrSample'"), false, 'no per-card sample helper is imported any more')
})
