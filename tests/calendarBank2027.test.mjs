// 27 Dec 2026: the 2027 calendar bank. One row per day, and every row points at something we already verified:
// a hadith in the bank, or a verse by surah and ayah. Nothing is invented and no Hijri date is computed here —
// the Hijri occasions come from the official statement in their own table.
//
// 28 Dec 2026 (main, on Ahmed's rule that a card changes without an app update): the bank is now a year from the day
// it was built - 2026-12-28 through 2027-12-31 - and every card in it is used once. A year counted from today used to
// run off the front of a bank that started on 1 January, and twenty-four verses were used twice inside it.
import test from 'node:test'
import assert from 'node:assert/strict'
import calendar from '../src/data/calendarBank2027.json' with { type: 'json' }
import hadithBank from '../src/data/hadithSources.json' with { type: 'json' }

const numbers = new Set(hadithBank.entries.map(entry => entry.number))

test('the bank covers every day of 2027 once, and starts on the day it was built', () => {
  const dates = calendar.days.map(day => day.date)
  assert.equal(new Set(dates).size, dates.length, 'no day repeats')
  assert.equal(dates[0], calendar.startsOn)
  assert.equal(calendar.startsOn, '2026-12-28')
  assert.equal(dates[dates.length - 1], '2027-12-31')
  const year = dates.filter(date => date.startsWith('2027-'))
  assert.equal(year.length, 365, 'every day of 2027 is in the bank')
  assert.equal(new Set(year).size, 365, 'no day of 2027 repeats')
  assert.equal(year[0], '2027-01-01')
  assert.equal(year[364], '2027-12-31')
  for (const date of dates) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(date >= '2026-12-28' && date <= '2027-12-31', `${date} is outside the bank`)
  }
})

test('no card is used twice in the bank', () => {
  const key = day => (day.kind === 'ayah' ? `ayah:${day.surah}:${day.ayah}` : `hadith:${day.ref}`)
  const keys = calendar.days.map(key)
  assert.equal(new Set(keys).size, keys.length, 'a verse or a hadith appears twice')
})

test('a hadith day points at a hadith the bank already holds', () => {
  const hadithDays = calendar.days.filter(day => day.kind === 'hadith')
  assert.ok(hadithDays.length > 100)
  for (const day of hadithDays) {
    assert.ok(Number.isInteger(day.ref), `${day.date}: the reference is not a hadith number`)
    assert.ok(numbers.has(day.ref), `${day.date}: Bukhari ${day.ref} is not in the verified bank`)
  }
})

test('a verse day carries the verse itself, not only a reference', () => {
  const verseDays = calendar.days.filter(day => day.kind === 'ayah')
  for (const day of verseDays) {
    assert.ok(Number.isInteger(day.surah) && day.surah >= 1 && day.surah <= 114, `${day.date}: no surah number`)
    assert.ok(Number.isInteger(day.ayah) && day.ayah >= 1, `${day.date}: no ayah number`)
    assert.ok(String(day.body || '').trim().length > 5, `${day.date}: no verse text`)
    assert.match(String(day.body), /[\u0600-\u06FF]/, `${day.date}: the body is not Arabic`)
    // 2026-12-27 is when the mushaf text was read; the one verse carried over from the bundled deck keeps the date
    // that is already printed on the card on screen (2026-12-08), so the day the bank lands changes no card.
    assert.ok(['2026-12-27', '2026-12-08'].includes(day.verifiedOn), `${day.date}: the text has no read date`)
    assert.ok(String(day.ref).endsWith(`: ${day.ayah}`), `${day.date}: the reference and the stored ayah disagree`)
  }
})

test('a verse day names its surah and ayah, and every day has a theme', () => {
  const verseDays = calendar.days.filter(day => day.kind === 'ayah')
  assert.ok(verseDays.length > 200)
  for (const day of verseDays) assert.match(String(day.ref), /^سورة .+?: \d+$/, `${day.date}: ${day.ref}`)
  for (const day of calendar.days) assert.ok(String(day.theme || '').trim().length, `${day.date} has no theme`)
  assert.deepEqual([...new Set(calendar.days.map(day => day.kind))].sort(), ['ayah', 'hadith'])
})
