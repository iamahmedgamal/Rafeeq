// Adhkar period (2026-12-05): the morning and evening sets follow the prayer times the app already
// computed - morning from Fajr to Maghrib, evening from Maghrib to Fajr - so the switch moves with
// the season and the city instead of a fixed hour. These tests pin the boundary and pin the fact
// that two cities on the same day do not switch at the same minute.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { adhkarPeriodFor, ADHKAR_MORNING, ADHKAR_EVENING } = await import('../src/utils/adhkarPeriod.js')

// Dar al-Ifta's published times for 05/12/2026, the same rows the prayer check used.
const CAIRO = { Fajr: '05:04', Maghrib: '16:55', timezone: 'Africa/Cairo' }
const ASWAN = { Fajr: '04:50', Maghrib: '17:01', timezone: 'Africa/Cairo' }
const at = (hhmm, day = '2026-12-05') => new Date(`${day}T${hhmm}:00+02:00`)

test('Cairo switches to the morning set at Fajr and to the evening set at Maghrib', () => {
  assert.equal(adhkarPeriodFor(at('04:30'), CAIRO, CAIRO.timezone), ADHKAR_EVENING)
  assert.equal(adhkarPeriodFor(at('05:03'), CAIRO, CAIRO.timezone), ADHKAR_EVENING)
  assert.equal(adhkarPeriodFor(at('05:04'), CAIRO, CAIRO.timezone), ADHKAR_MORNING, 'the minute of Fajr is already morning')
  assert.equal(adhkarPeriodFor(at('12:00'), CAIRO, CAIRO.timezone), ADHKAR_MORNING)
  assert.equal(adhkarPeriodFor(at('16:54'), CAIRO, CAIRO.timezone), ADHKAR_MORNING)
  assert.equal(adhkarPeriodFor(at('16:55'), CAIRO, CAIRO.timezone), ADHKAR_EVENING, 'the minute of Maghrib is already evening')
  assert.equal(adhkarPeriodFor(at('23:30'), CAIRO, CAIRO.timezone), ADHKAR_EVENING)
})

test('the same minute is morning in Aswan while it is evening in Cairo', () => {
  assert.equal(adhkarPeriodFor(at('16:56'), CAIRO, CAIRO.timezone), ADHKAR_EVENING)
  assert.equal(adhkarPeriodFor(at('16:56'), ASWAN, ASWAN.timezone), ADHKAR_MORNING)
  assert.equal(adhkarPeriodFor(at('04:55'), CAIRO, CAIRO.timezone), ADHKAR_EVENING)
  assert.equal(adhkarPeriodFor(at('04:55'), ASWAN, ASWAN.timezone), ADHKAR_MORNING)
})

test('with no usable times it returns nothing rather than guessing a set', () => {
  assert.equal(adhkarPeriodFor(at('12:00'), null, 'Africa/Cairo'), null)
  assert.equal(adhkarPeriodFor(at('12:00'), { Fajr: '', Maghrib: '16:55' }, 'Africa/Cairo'), null)
  assert.equal(adhkarPeriodFor(at('12:00'), { Fajr: '17:00', Maghrib: '05:00' }, 'Africa/Cairo'), null)
})

test('the two reminder templates are anchored to Fajr and Maghrib, not left on a fixed hour', () => {
  const src = fs.readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')
  assert.match(src, /id:'adhkar_morning'[^\n]*prayerAnchor:'Fajr'/, 'the morning reminder is anchored to Fajr')
  assert.match(src, /id:'adhkar_evening'[^\n]*prayerAnchor:'Maghrib'/, 'the evening reminder is anchored to Maghrib')
  // The anchored ones must be skipped by the fixed-hour scheduler, or the phone would get both.
  assert.match(src, /t\.prayerAnchor&&adhkarAnchoredScheduled/, 'the fixed-hour pass skips an anchored template')
})
