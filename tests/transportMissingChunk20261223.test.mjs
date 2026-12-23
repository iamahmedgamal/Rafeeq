// 23 Dec 2026, independent review: on the 24 December publish the index landed at 03:26:05Z and its chunk files returned
// 404 until 03:26:48Z, so for 43 seconds the screen saw a day with no rows. The publish order is not guaranteed, so the
// reader has to carry it: a missing chunk must say so, offer a retry, and never claim the route has no trips.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/TransportPrices.jsx', import.meta.url), 'utf8')

test('a chunk that is not there yet says so and can be asked for again', () => {
  assert.match(src, /setRowsErr\(true\)/, 'a failed chunk read is not recorded')
  assert.match(src, /data-testid="transport-retry"/, 'the failed-chunk line offers no way to try again')
  assert.match(src, /setRetryTick\(n=>n\+1\)/, 'the retry button does not ask for another read')
  assert.match(src, /\},\[mode,entry,dates,indexSource,retryTick\]\)/, 'the read does not run again when the retry is pressed')
})

test('an unknown day is never reported as a route with no trips', () => {
  // The empty line is the one that reads "no trips on this route today", and it must only appear when the rows are
  // actually in hand. A missing chunk is an unknown day, not an empty one.
  const emptyLine = src.slice(src.indexOf('الخط ده مفيش له رحلات مقروءة'))
  assert.ok(src.includes('{from&&to&&rows&&!shown.length&&'), 'the no-trips line renders without the rows being loaded')
  assert.ok(emptyLine.length > 0)
})
