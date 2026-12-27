// 27 Dec 2026: the 2027 calendar bank. One row per day, and every row points at something we already verified:
// a hadith in the bank, or a verse by surah and ayah. Nothing is invented and no Hijri date is computed here —
// the Hijri occasions come from the official statement in their own table.
import test from 'node:test'
import assert from 'node:assert/strict'
import calendar from '../src/data/calendarBank2027.json' with { type: 'json' }
import hadithBank from '../src/data/hadithSources.json' with { type: 'json' }

const numbers = new Set(hadithBank.entries.map(entry => entry.number))

test('the bank is every day of 2027, once', () => {
  assert.equal(calendar.days.length, 365)
  const dates = calendar.days.map(day => day.date)
  assert.equal(new Set(dates).size, 365, 'no day repeats')
  assert.equal(dates[0], '2027-01-01')
  assert.equal(dates[364], '2027-12-31')
  for (const date of dates) assert.match(date, /^2027-\d{2}-\d{2}$/)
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
    assert.equal(day.verifiedOn, '2026-12-27', `${day.date}: the text has no read date`)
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
