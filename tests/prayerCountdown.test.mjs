import assert from 'node:assert/strict'
import test from 'node:test'
import { getDatedPrayerState, getNextPrayer, getPrayerIntervalProgress } from '../src/utils/worshipHelpers.js'

test('prayer countdown and progress use the next dated Fajr after Isha', () => {
  const now = new Date(2026, 10, 19, 23, 30)
  const today = { Fajr: '05:00', Isha: '19:00' }
  const tomorrow = { Fajr: '05:07' }
  assert.equal(getNextPrayer(today, now, tomorrow).minsLeft, 337)
  assert.equal(getPrayerIntervalProgress(today, now, tomorrow).nextTime, '05:07')
  assert.equal(getPrayerIntervalProgress(today, now, tomorrow).minsLeft, 337)
})


test('display and widget calculations use prayer timezone at midnight', () => {
  const now = new Date('2026-11-19T22:15:00Z')
  const snapshot = { dateKey: '2026-11-19', timezone: 'Africa/Cairo', timings: { Fajr: '05:00', Isha: '19:00' } }
  const calendar = [{ dateKey: '2026-11-20', timezone: 'Africa/Cairo', timings: { Fajr: '05:07' } }]
  const state = getDatedPrayerState(snapshot, calendar, now)
  assert.equal(state.todayKey, '2026-11-20')
  assert.equal(state.today.timings.Fajr, '05:07')
  assert.equal(state.next.key, 'Fajr')
  assert.equal(state.next.minsLeft, 292)
  assert.equal(state.progress.minsLeft, 292)
})

test('dated countdown never substitutes yesterday’s Fajr when the next day is unavailable', () => {
  const snapshot = { dateKey: '2026-11-19', timezone: 'Africa/Cairo', timings: { Fajr: '05:00', Isha: '19:00' } }
  const state = getDatedPrayerState(snapshot, [], new Date('2026-11-19T21:00:00Z'))
  assert.equal(state.next, null)
  assert.equal(state.progress, null)
})
