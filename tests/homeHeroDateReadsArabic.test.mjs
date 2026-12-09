// 9 Dec, the real-app review: the hero printed «الأربعاء 09/12/2026» while «صلاتك» on the same screen printed
// «9 ديسمبر 2026». One screen, one shape. The hero reads the shared arDate, not a numeric formatter.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate, todayIso } from '../src/utils/dateFormat.js'

const hub = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

test('the hero date is built with arDate', () => {
  assert.match(hub, /const todayStr=`\$\{weekdayAr\(new Date\(\),homeZone\)\} \$\{arDate\(todayIso\(new Date\(\),homeZone\)\)\}`/)
})

test('the hero no longer formats its date numerically', () => {
  assert.doesNotMatch(hub, /todayStr=`[^`]*arDateTime/)
})

test('arDate gives the shape the rest of the screen uses', () => {
  assert.equal(arDate('2026-12-09'), '9 ديسمبر 2026')
  assert.equal(arDate('2026-11-26'), '26 نوفمبر 2026')
})

test('todayIso answers in the zone it is given', () => {
  assert.equal(todayIso(new Date('2026-12-09T22:30:00Z'), 'Africa/Cairo'), '2026-12-10')
  assert.equal(todayIso(new Date('2026-12-09T22:30:00Z'), 'America/New_York'), '2026-12-09')
})
