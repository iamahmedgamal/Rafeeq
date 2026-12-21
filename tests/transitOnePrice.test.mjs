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
  // 21 Dec: that one paragraph is written twice, once per language branch of the same line, so the link appears in
  // both branches. The rule is about the reader seeing one link: it still lives in exactly one place on the screen.
  const linkLines = s.split('\n').filter(l => l.includes('<a href={BOOKING_URL}'))
  assert.equal(linkLines.length, 1, 'one paragraph carries the booking link')
  assert.equal((s.match(/<a href=\{BOOKING_URL\}/g) || []).length, 2, 'once per language branch of that paragraph')
  assert.equal((s.match(/const BOOKING_URL/g) || []).length, 1, 'one constant')
  assert.equal(s.includes('href={evidence.source}'), false, 'the second link out to the same site is gone')
})

test('the dead train list state went with the list', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('filteredTrains'), false)
  assert.equal(t.includes('trainFrom'), false)
  assert.equal(t.includes('trainQ'), false)
  assert.equal(t.includes("from '../utils/enrSample'"), false, 'no per-card sample helper is imported any more')
})
