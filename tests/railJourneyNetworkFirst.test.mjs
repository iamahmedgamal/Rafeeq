import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/components/RailJourneyFinder.jsx', import.meta.url), 'utf8')

// The train finder read the bundle and nothing else. The bundle carries one day of trains and a file name carries its
// own day, so a search for any other day found no file at all and answered "no matching results" - an empty screen
// that reads as "no trains run" (Ahmed, 20 Dec 2026). The price screen already asks the site first and keeps the
// bundle as the offline answer; the finder now does the same, with the same limits.

test('the finder asks the site for the index, with the bundle as the offline answer', () => {
  assert.match(src, /loadTransportIndex\(\{ fetchImpl:/)
  assert.match(src, /bundled: \(\) => import\('\.\.\/data\/transportPrices\.index\.json'\)/)
})

test('the rows come from the site first and the bundle when the site does not answer', () => {
  assert.match(src, /const job = \(!budget \|\| budget\.left > 0/)
  assert.match(src, /\.catch\(fromBundle\)/)
})

test('one search does not download a whole day of trains', () => {
  assert.match(src, /const TRAIN_FETCH_BUDGET_BYTES = 4 \* 1024 \* 1024/)
  assert.match(src, /budget\.left -= bytes/)
  assert.match(src, /await loadFile\(boarding\.file, budget\)/)
})

test('the network read keeps the same two limits as the price screen', () => {
  assert.match(src, /TRANSPORT_FETCH_TIMEOUT_MS/)
  assert.match(src, /TRANSPORT_MAX_BYTES/)
  assert.match(src, /controller\.abort\(\)/)
})

test('a file already read is not read again', () => {
  assert.match(src, /if \(fileJobs\.has\(file\)\) return fileJobs\.get\(file\)/)
})
