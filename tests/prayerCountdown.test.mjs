import assert from 'node:assert/strict'
import test from 'node:test'
import { getNextPrayer, getPrayerIntervalProgress } from '../src/utils/worshipHelpers.js'

test('prayer countdown and progress use the next dated Fajr after Isha', () => {
  const now = new Date(2026, 10, 19, 23, 30)
  const today = { Fajr: '05:00', Isha: '19:00' }
  const tomorrow = { Fajr: '05:07' }
  assert.equal(getNextPrayer(today, now, tomorrow).minsLeft, 337)
  assert.equal(getPrayerIntervalProgress(today, now, tomorrow).nextTime, '05:07')
  assert.equal(getPrayerIntervalProgress(today, now, tomorrow).minsLeft, 337)
})
