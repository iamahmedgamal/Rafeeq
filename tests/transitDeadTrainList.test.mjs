import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('the curated train catalog is no longer wired into the transport screen', () => {
  assert.equal(src.includes('allTrains'), false, 'allTrains is gone')
  assert.equal(src.includes('railStations'), false, 'railStations is gone')
  assert.equal(src.includes('managedNumbers'), false, 'managedNumbers is gone')
  assert.equal(/\bTRAINS\b/.test(src), false, 'the TRAINS catalog is no longer imported or used here')
})
