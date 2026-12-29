// 28 Dec 2026: the site told every visitor, for thirty days, that Ramadan starts tomorrow.
//
// `worshipHelpers.js` had `if (hMonth === 9) return { title: «بكرة أول يوم رمضان» }` - the month, not the day. The
// English dictionary carried the same line ("Ramadan starts tomorrow"). So from 1 Ramadan to 30 Ramadan the fasting
// reminder on the live site announced the first day of Ramadan, every day. Wrong worship information is not a wording
// problem: a person reading it on the 14th is being told the month has not started.
//
// The reminder is said the night before, so the line belongs to the night whose TOMORROW is 1 Ramadan and nowhere else.
// The day itself gets its own line on the card («أول يوم رمضان» / «اليوم {day} من رمضان»).
import test from 'node:test'
import assert from 'node:assert/strict'
import { getFastingReminder, fastingForDay } from '../src/utils/worshipHelpers.js'

const noon = new Date('2026-12-28T12:00:00Z')
const night = (hijri, opts) => getFastingReminder(hijri, noon, 'UTC', opts)
const card = (hijri, opts) => fastingForDay(hijri, noon, 'UTC', opts)
const RAMADAN_FIRST = 'بكرة أول يوم رمضان'

test('the night before the first of Ramadan is the only night that says Ramadan starts tomorrow', () => {
  // 29 Dec 2026 (main): a date alone does not say whether it is the day being lived or the day the notice is about.
  // The caller that hands in TOMORROW's date says so with `about: 'tomorrow'`; without it the date is today, and the
  // first of Ramadan is a day already being fasted - «بكرة أول يوم رمضان» there tells a person the month has not begun.
  assert.equal(night('01-09-1448', { about: 'tomorrow' }).title, RAMADAN_FIRST)
  assert.equal(night('01-09-1448').title, 'شهر رمضان المبارك')
  // Every other day of the month: the old code answered the same sentence to all of them.
  for (const day of ['02', '03', '07', '14', '21', '27', '29', '30']) {
    const line = night(`${day}-09-1448`)
    assert.notEqual(line?.title, RAMADAN_FIRST, `${day} Ramadan must not announce that Ramadan starts tomorrow`)
  }
})

test('the card names the Ramadan day the person is actually in', () => {
  assert.equal(card('01-09-1448').title, 'أول يوم رمضان')
  assert.equal(card('14-09-1448').title, 'اليوم 14 من رمضان')
  assert.equal(card('30-09-1448').title, 'اليوم 30 من رمضان')
  assert.equal(card('14-09-1448').kind, 'ramadan')
})

test('a month nobody has settled asserts neither the day nor the month', () => {
  // The boundary rule outranks the Ramadan line: an unannounced start could make today the last of Sha'ban.
  assert.notEqual(card('01-09-1448', { unresolved: true }).title, 'أول يوم رمضان')
  assert.notEqual(night('01-09-1448', { unresolved: true }).title, RAMADAN_FIRST)
  assert.equal(card('01-09-1448', { unresolved: true }).title, 'راجع إعلان دار الإفتاء')
})

test('Ashura keeps both recommended fasts beside it', () => {
  // The site had shortened this to «الحادي عشر» alone, which drops one of the two the Sunnah recommends.
  assert.equal(night('10-01-1448').detail, 'يكفّر السنة الماضية، ويُستحب صيام تاسوعاء أو الحادي عشر معه.')
  assert.equal(night('09-01-1448').title, 'تاسوعاء (وغدًا عاشوراء)')
})
