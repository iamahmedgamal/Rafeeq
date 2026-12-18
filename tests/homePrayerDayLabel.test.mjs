import test from 'node:test'
import assert from 'node:assert/strict'
import { prayerDayLabel } from '../src/utils/worshipHelpers.js'
import { readFileSync } from 'node:fs'

// The home card said «غدًا الاثنين» beside a Dhuhr five hours away, on a Sunday morning. The string was a fasting
// reminder rendered inside the prayer's own header line, and the card had no day label of its own to contradict it.
test('a next prayer later today carries no weekday', () => {
  assert.equal(prayerDayLabel('2026-12-06', '2026-12-06'), '')
})

test('a next prayer after midnight carries the weekday, and tomorrow says so', () => {
  assert.equal(prayerDayLabel('2026-12-07', '2026-12-06'), 'غدًا')
  assert.equal(prayerDayLabel('2026-12-09', '2026-12-06'), 'الأربعاء')
  assert.equal(prayerDayLabel('2026-12-07', '2026-12-06', 'en'), 'tomorrow')
})

test('the fasting reminder never renders inside the prayer line', () => {
  const src = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
  // The prayer's own row carries the name and its clock capsule. It must not carry the reminder:
  // the reminder is the live line, its own line under the progress bar.
  const reminder = src.indexOf('data-testid="home-live-line"')
  assert.ok(reminder > 0, 'the live line is on the face')
  assert.ok(reminder > src.indexOf('home-prayer-clock-capsule'), 'the reminder renders after the clock, not in the prayer row')
  assert.ok(reminder > src.indexOf('role="progressbar"'), 'and under the progress bar')
})
