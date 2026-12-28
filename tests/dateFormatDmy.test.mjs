import { fileURLToPath as nativeFilePath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { dmy, isoToDmy, dmyToIso, maskDmy } from '../src/utils/dateFormat.js'

test('ISO dates display day first', () => {
  assert.equal(dmy('2026-11-28'), '28/11/2026')
  assert.equal(dmy('آخر مراجعة 2026-01-05 و2026-12-31'), 'آخر مراجعة 05/01/2026 و31/12/2026')
  assert.equal(dmy('2026-11-28T10:00:00Z'), '2026-11-28T10:00:00Z')
  assert.equal(dmy(undefined), undefined)
  assert.equal(isoToDmy('2026-03-09'), '09/03/2026')
})

test('typed dd/mm/yyyy parses to ISO and rejects impossible days', () => {
  assert.equal(dmyToIso('05/03/2026'), '2026-03-05')
  assert.equal(dmyToIso('5-3-2026'), '2026-03-05')
  assert.equal(dmyToIso('31/02/2026'), '')
  assert.equal(dmyToIso('03/25/2026'), '')
  assert.equal(maskDmy('05032026'), '05/03/2026')
  assert.equal(maskDmy('0503'), '05/03')
})

test('a date that cannot exist is named on the field, not silently kept', async () => {
  const { dateFieldError } = await import('../src/utils/dateFormat.js')
  assert.equal(dateFieldError(''), '')
  assert.equal(dateFieldError('05/03'), '', 'still being typed')
  assert.equal(dateFieldError('05/03/2026'), '')
  assert.match(dateFieldError('31/02/2026'), /غير صحيح/)
  assert.match(dateFieldError('99/99/9999'), /غير صحيح/)
  assert.match(dateFieldError('05/03/2030', { max: '2026-12-08' }), /08\/12\/2026 أو قبله/)
  assert.match(dateFieldError('05/03/2020', { min: '2026-12-08' }), /من 08\/12\/2026/)
})

test('no native date input is left in src (it follows the phone locale)', () => {
  const hits = []
  const walk = dir => { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) walk(p); else if (/\.jsx$/.test(name) && /type="date"/.test(readFileSync(p, 'utf8'))) hits.push(p) } }
  walk(nativeFilePath(new URL('../src', import.meta.url)))
  assert.deepEqual(hits, [])
})

test('arDateTime prints the day in words in the zone passed, and ignores empty values', async () => {
  const { arDateTime } = await import('../src/utils/dateFormat.js')
  assert.equal(arDateTime('2026-11-14T10:00:00Z', { time: false, timeZone: 'Africa/Cairo' }), '14 نوفمبر 2026')
  assert.equal(arDateTime('2026-11-14T22:30:00Z', { time: false, timeZone: 'Africa/Cairo' }), '15 نوفمبر 2026')
  assert.match(arDateTime('2026-11-14T10:00:00Z', { timeZone: 'Africa/Cairo' }), /^14 نوفمبر 2026، \d{1,2}:\d{2} [صم]$/)
  assert.equal(arDateTime(null), '')
  assert.equal(arDateTime('not a date'), '')
})

test('weekdayAr and hijriWords give words with Latin digits', async () => {
  const { weekdayAr, hijriWords } = await import('../src/utils/dateFormat.js')
  assert.equal(weekdayAr('2026-11-30T10:00:00Z', 'Africa/Cairo'), 'الاثنين')
  assert.match(hijriWords('2026-11-30T10:00:00Z', 'Africa/Cairo'), /^\d{1,2} .+ \d{4}$/)
  assert.ok(!hijriWords('2026-11-30T10:00:00Z', 'Africa/Cairo').includes('هـ'), 'no era suffix (approved Hijri format)')
  assert.equal(hijriWords('bad'), '')
})

test('date helpers follow the zone the caller passes instead of always Cairo', async () => {
  const { arDateTime, weekdayAr, hijriWords } = await import('../src/utils/dateFormat.js')
  // 22:30 UTC on 14 November is already the 15th in Cairo but still the evening of the 14th in New York.
  const at = '2026-11-14T22:30:00Z'
  assert.equal(arDateTime(at, { time: false, timeZone: 'Africa/Cairo' }), '15 نوفمبر 2026')
  assert.equal(arDateTime(at, { time: false, timeZone: 'America/New_York' }), '14 نوفمبر 2026')
  assert.equal(arDateTime(at, { time: false, timeZone: 'Asia/Riyadh' }), '15 نوفمبر 2026')
  assert.equal(weekdayAr(at, 'America/New_York'), 'السبت')
  assert.equal(weekdayAr(at, 'Asia/Riyadh'), 'الأحد')
  assert.equal(hijriWords(at, 'America/New_York'), '4 جمادى الآخرة 1448')
  assert.equal(hijriWords(at, 'Africa/Cairo'), '5 جمادى الآخرة 1448')
})

test('an unknown zone falls back to the phone zone, never silently to Cairo', async () => {
  const { arDateTime, weekdayAr } = await import('../src/utils/dateFormat.js')
  const at = '2026-11-14T22:30:00Z'
  assert.match(arDateTime(at, { time: false, timeZone: 'Not/AZone' }), /^\d{1,2} [\u0600-\u06FF]+ \d{4}$/)
  assert.equal(arDateTime(at, { time: false, timeZone: '' }), arDateTime(at, { time: false, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }))
  // no zone at all is the phone's zone, not Cairo's
  assert.equal(arDateTime(at, { time: false }), arDateTime(at, { time: false, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }))
  assert.equal(weekdayAr(at), weekdayAr(at, Intl.DateTimeFormat().resolvedOptions().timeZone))
  assert.ok(weekdayAr(at, 'Not/AZone'))
})
