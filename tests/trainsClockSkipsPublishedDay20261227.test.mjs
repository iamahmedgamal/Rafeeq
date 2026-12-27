// A trains-only read does not re-read a day the index already publishes.
//
// 27 Dec 2026: the new trains clock (transport-trains-daily.yml) dispatched at 13:51Z. The "already read" skip in
// scripts/refresh-transport-prices.mjs only looked at the BUS sets, so the run re-read 2026-12-28 - published at
// 11:22Z the same day - and ENR answered fewer rows the second time, because the departures that sold out are gone.
// The chunks were rewritten shorter than the set that describes them, the snapshot gate stopped the publish, and main
// kept the good day. The rule this pins: the skip is about the READ KIND, and a trains-only run asks the trains.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../scripts/refresh-transport-prices.mjs', import.meta.url), 'utf8')

test('a trains-only refresh skips a day the index already carries trains for', () => {
  assert.match(source, /const trainsOnly = flag\('trains'\)/, 'the skip no longer knows it is a trains-only run')
  assert.match(source, /index\?\.trains\?\.sets\?\.\[day\]/, 'the skip does not look at the train sets')
  assert.match(source, /index\?\.meta\?\.sets\?\.trainsByDate\?\.\[day\]/, 'the skip ignores the per-date train map the site reads')
  assert.match(source, /if \(!flag\('force'\) && alreadyRead\(day\)\)/, 'the skip is no longer applied before the read')
})

test('the bus skip is unchanged: it still needs the day to reach the bus target', () => {
  assert.match(source, /assetsOf\(index\.buses\.sets\[day\]\) >= assetsTarget\(index\)/, 'the bus skip lost its target check')
})
