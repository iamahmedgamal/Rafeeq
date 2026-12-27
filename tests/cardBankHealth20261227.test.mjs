// 27 Dec 2026: the bank's health is a measurement, not a feeling. A day inside the bank's year with no row, a verse
// with no text, or a hadith number the verified bank does not hold is a real gap; a day before the bank's year is the
// bundled deck's job and is reported as such instead of counted as missing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, cardBankHealth, cairoToday } from '../scripts/check-card-bank.mjs'
import calendar from '../src/data/calendarBank2027.json' with { type: 'json' }
import hadith from '../src/data/hadithSources.json' with { type: 'json' }

test('the real bank covers its whole year', () => {
  const report = cardBankHealth({ calendar, hadith, from: '2027-01-01', days: 365 })
  assert.equal(report.covered, 365)
  assert.deepEqual(report.missing, [])
})

test('a gap inside the year is named, and a day before it is not a gap', () => {
  const trimmed = { ...calendar, days: calendar.days.filter((row) => row.date !== '2027-03-04') }
  const report = cardBankHealth({ calendar: trimmed, hadith, from: '2027-03-01', days: 7 })
  assert.deepEqual(report.missing.map((gap) => gap.date), ['2027-03-04'])
  const early = cardBankHealth({ calendar, hadith, from: '2026-12-30', days: 4 })
  assert.deepEqual(early.beforeBank.map((gap) => gap.date), ['2026-12-30', '2026-12-31'])
  assert.equal(early.covered, 2)
})

test('a verse with no text and a hadith outside the bank are both gaps', () => {
  const broken = {
    ...calendar,
    days: calendar.days.map((row) => (row.date === '2027-02-02' ? { ...row, body: '' } : row)),
  }
  const verseGap = cardBankHealth({ calendar: broken, hadith, from: '2027-02-01', days: 3 })
  assert.deepEqual(verseGap.missing, [{ date: '2027-02-02', why: 'the verse has no text' }])
  const hadithDay = calendar.days.find((row) => row.kind === 'hadith')
  const noHadith = { ...hadith, entries: hadith.entries.filter((entry) => entry.number !== hadithDay.ref) }
  const hadithGap = cardBankHealth({ calendar, hadith: noHadith, from: hadithDay.date, days: 1 })
  assert.equal(hadithGap.missing.length, 1)
  assert.match(hadithGap.missing[0].why, /not in the hadith bank/)
})

test('dates move a day at a time, and today is Cairo\'s today', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2027-03-01', -1), '2027-02-28')
  assert.match(cairoToday(new Date('2026-12-27T22:30:00Z')), /^2026-12-2[78]$/)
})
