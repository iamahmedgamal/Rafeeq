// A correction published from the panel reaches the device's own prayer arithmetic (19 Dec 2026). The shipped
// table is the floor: a method the build does not compute stays refused, and an override can only change the
// numbers of a method it already knows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PRAYER_METHOD_PARAMS, prayerMethodParams, prayerMethodOverrides, setPrayerMethodOverrides } from '../src/data/prayerMethodParams.js'
import { localTimings } from '../src/utils/prayerLocal.js'

const cairo = { latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', dateKey: '2026-12-19' }

test('with nothing published the shipped row is what the device computes with', () => {
  setPrayerMethodOverrides({})
  assert.deepEqual(prayerMethodOverrides(), {})
  assert.equal(prayerMethodParams(5).fajrAngle, 19.5)
  assert.equal(prayerMethodParams(5).ishaAngle, 17.5)
})

test('a published angle replaces the shipped one and leaves the rest of the row alone', () => {
  setPrayerMethodOverrides({ 5: { fajrAngle: 19.6 } })
  const row = prayerMethodParams(5)
  assert.equal(row.fajrAngle, 19.6)
  assert.equal(row.ishaAngle, 17.5)
  assert.equal(row.name, PRAYER_METHOD_PARAMS[5].name)
  setPrayerMethodOverrides({})
  assert.equal(prayerMethodParams(5).fajrAngle, 19.5, 'clearing the publication restores the shipped row')
})

test('publishing Isha as minutes clears the shipped angle instead of leaving it to win', () => {
  setPrayerMethodOverrides({ 5: { ishaMinutes: 90 } })
  const row = prayerMethodParams(5)
  assert.equal(row.ishaAngle, undefined)
  assert.equal(row.ishaMinutes, 90)
  setPrayerMethodOverrides({ 5: { ishaAngle: 17.6 } })
  const back = prayerMethodParams(5)
  assert.equal(back.ishaAngle, 17.6)
  assert.equal(back.ishaMinutes, undefined)
  setPrayerMethodOverrides({})
})

test('a Maghrib published in minutes clears the shipped angle the same way', () => {
  setPrayerMethodOverrides({ 7: { maghribMinutes: 5 } })
  assert.equal(prayerMethodParams(7).maghribAngle, undefined)
  assert.equal(prayerMethodParams(7).maghribMinutes, 5)
  setPrayerMethodOverrides({})
})

test('a correction adds to the method offsets, and a zero takes it back to the method', () => {
  setPrayerMethodOverrides({ 13: { offsetDhuhr: 9 } })
  assert.equal(prayerMethodParams(13).offsets.Dhuhr, 9, 'a published correction wins over the shipped offset')
  assert.equal(prayerMethodParams(13).offsets.Sunrise, -7, 'the other shipped offsets stay')
  setPrayerMethodOverrides({ 13: { offsetDhuhr: 0 } })
  assert.equal(prayerMethodParams(13).offsets.Dhuhr, undefined, 'zero removes the correction')
  setPrayerMethodOverrides({ 5: { offsetAsr: 2 } })
  assert.equal(prayerMethodParams(5).offsets.Asr, 2, 'a method with no shipped offsets gains one')
  setPrayerMethodOverrides({ 5: { offsetAsr: 0 } })
  assert.equal(prayerMethodParams(5).offsets, undefined, 'and loses it again')
  setPrayerMethodOverrides({})
})

test('the override map only carries methods the build ships, so a stray id changes nothing', () => {
  setPrayerMethodOverrides({ 1234: { fajrAngle: 10 }, 12: { fajrAngle: 10 }, '5': { fajrAngle: 19.6 } })
  assert.deepEqual(Object.keys(prayerMethodOverrides()), ['5'])
  assert.equal(prayerMethodParams(1234), null)
  assert.equal(prayerMethodParams(12), null, 'a method left to the provider stays left to the provider')
  assert.equal(prayerMethodParams(5).fajrAngle, 19.6)
  setPrayerMethodOverrides({})
})

test('a damaged or missing override object is no override at all', () => {
  setPrayerMethodOverrides(null)
  assert.deepEqual(prayerMethodOverrides(), {})
  setPrayerMethodOverrides({ 5: null })
  assert.deepEqual(prayerMethodOverrides(), {})
  setPrayerMethodOverrides('not a map')
  assert.deepEqual(prayerMethodOverrides(), {})
})

test('the published angle is the one the Cairo clock is computed from', () => {
  setPrayerMethodOverrides({})
  const before = localTimings({ ...cairo, method: 5 })
  assert.ok(before.Fajr)
  // One degree deeper on Fajr moves the time earlier, so the two cannot be the same minute.
  // A deeper Fajr angle is a darker sky, so Fajr comes earlier: 18° has to print later than 19.5°.
  setPrayerMethodOverrides({ 5: { fajrAngle: 18 } })
  const after = localTimings({ ...cairo, method: 5 })
  assert.notEqual(after.Fajr, before.Fajr)
  assert.ok(after.Fajr > before.Fajr, 'a shallower Fajr angle is a later Fajr')
  setPrayerMethodOverrides({})
  assert.deepEqual(localTimings({ ...cairo, method: 5 }), before)
})

test('a published precaution minute moves the printed time by that minute', () => {
  setPrayerMethodOverrides({})
  const plain = localTimings({ ...cairo, method: 5 })
  setPrayerMethodOverrides({ 5: { offsetDhuhr: 3 } })
  const shifted = localTimings({ ...cairo, method: 5 })
  const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
  assert.equal(minutes(shifted.Dhuhr) - minutes(plain.Dhuhr), 3)
  setPrayerMethodOverrides({})
})
