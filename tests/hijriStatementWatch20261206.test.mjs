// The watcher's decisions, tested without the network: every page it would read is injected.
import test from 'node:test'
import assert from 'node:assert/strict'

import { STATEMENTS } from './fixtures/darAlIftaStatements.mjs'
const W = await import('../server/_hijriStatementWatch.js')
const { mergeMonthRows, normalizeMonthRow, monthRow, betterRow } = await import('../src/utils/hijriMonths.js')

const statementText = id => STATEMENTS.find(statement => statement.id === id).text
const listingHtml = ids => `<html><body>${ids.map(id => `<a href="/ar/articles/details/${id}/x">خبر</a>`).join('')}</body></html>`
const row = (hm, start, extra = {}) => ({ hy: 1448, hm, start, sourceKind: 'announced', source: `https://www.dar-alifta.org/ar/articles/details/${1000 + hm}`, confirmedBy: 'watcher', confirmedAt: '2026-11-10T20:00:00Z', ...extra })

// The month after Jumada al-Akhira 1448 (11 Nov 2026) is Rajab, expected on 10 or 11 December 2026.
const ROWS = [row(6, '2026-11-11')]
const NIGHT = Date.parse('2026-12-10T19:30:00Z') // 21:30 in Cairo, inside the window

const page = (listing, pages) => async url => {
  if (url === W.LISTING_URL) return { text: listing, url }
  const id = Number(String(url).split('/').pop())
  if (!pages[id]) throw Error('Page unavailable')
  return { text: pages[id], url }
}

test('the expected month and its two candidate days come from the newest row', () => {
  const expected = W.expectedMonth(ROWS)
  assert.deepEqual({ hy: expected.hy, hm: expected.hm, days: expected.days }, { hy: 1448, hm: 7, days: ['2026-12-10', '2026-12-11'] })
  // Muharram rolls the year over instead of counting a thirteenth month.
  assert.deepEqual(W.expectedMonth([row(12, '2026-05-18')]).hy, 1449)
  assert.equal(W.expectedMonth([row(12, '2026-05-18')]).hm, 1)
  assert.equal(W.expectedMonth([]), null)
})

test('the window is the sighting night in Cairo, and nothing else', () => {
  assert.equal(W.watchWindow(NIGHT, ROWS).open, true)
  assert.equal(W.watchWindow(Date.parse('2026-12-10T14:00:00Z'), ROWS).open, false, '15:00 Cairo is before maghrib')
  assert.equal(W.watchWindow(Date.parse('2026-12-10T14:00:00Z'), ROWS).reason, 'outside_window')
  assert.equal(W.watchWindow(Date.parse('2026-12-10T23:30:00Z'), ROWS).open, true, '01:30 Cairo on the 11th is still the night')
  assert.equal(W.watchWindow(Date.parse('2026-12-11T01:00:00Z'), ROWS).open, false, '03:00 Cairo is over')
  assert.equal(W.watchWindow(Date.parse('2026-12-11T05:00:00Z'), ROWS).open, false, '07:00 Cairo is over')
  assert.equal(W.watchWindow(NIGHT, []).reason, 'no_rows')
})

test('a statement about another month is refused, never written as ours', async () => {
  const pages = { 13000: statementText('12529') }
  const out = await W.readStatement({ now: NIGHT, state: {}, rows: ROWS, fetchPage: page(listingHtml([13000, 12999]), pages) })
  // 12529 is the Jumada al-Akhira statement, so as the Rajab statement it must be refused, not written.
  assert.equal(out.reason, 'unexpected_month')
  assert.equal(out.parsed.hm, 6)
})

test('the real statement for the awaited month confirms and carries its URL', async () => {
  // The Dhul-Hijjah 1447 statement, awaited as Dhul-Hijjah: same page, same parse, confirming role.
  const rows = [{ ...row(11, '2026-04-18'), hy: 1447 }]
  const pages = { 11149: statementText('11149') }
  const at = Date.parse('2026-05-16T20:00:00Z')
  const out = await W.readStatement({ now: at, state: {}, rows, fetchPage: page(listingHtml([11149]), pages) })
  assert.equal(out.reason, 'confirmed', `got ${out.reason}`)
  assert.equal(out.parsed.start, '2026-05-18')
  assert.equal(out.parsed.hm, 12)
  assert.equal(out.url, 'https://www.dar-alifta.org/ar/articles/details/11149')
})

test('nothing new in the listing means no page is opened beyond it', async () => {
  const calls = []
  const fetchPage = async url => { calls.push(url); return { text: listingHtml([12529]), url } }
  const out = await W.readStatement({ now: NIGHT, state: { lastSeenId: 12529 }, rows: ROWS, fetchPage })
  assert.equal(out.reason, 'no_new_article')
  assert.equal(calls.length, 1, 'one request: the listing')
})

test('a changed page shape writes nothing', async () => {
  const pages = { 13001: '<html><body>خبر عادي بدون بيان</body></html>' }
  const out = await W.readStatement({ now: NIGHT, state: {}, rows: ROWS, fetchPage: page(listingHtml([13001]), pages) })
  assert.equal(out.reason, 'no_statement')
  assert.equal(out.parsed, undefined)
})

test('a dead listing is reported, not retried in a loop', async () => {
  const fetchPage = async () => { throw Error('Page unavailable') }
  const out = await W.readStatement({ now: NIGHT, state: {}, rows: ROWS, fetchPage })
  assert.equal(out.reason, 'listing_unavailable')
  assert.equal(out.checked, true)
})

test('two looks inside twenty minutes cost one', async () => {
  const fetchPage = page(listingHtml([12529]), {})
  const first = await W.readStatement({ now: NIGHT, state: {}, rows: ROWS, fetchPage })
  assert.equal(first.checked, true)
  const second = await W.readStatement({ now: NIGHT + 60000, state: { lastCheckMs: NIGHT }, rows: ROWS, fetchPage })
  assert.equal(second.checked, false)
  assert.equal(second.reason, 'too_soon')
})

test('outside the window the watcher does not open the site at all', async () => {
  let calls = 0
  const fetchPage = async url => { calls++; return { text: '', url } }
  const out = await W.readStatement({ now: Date.parse('2026-12-10T12:00:00Z'), state: {}, rows: ROWS, fetchPage })
  assert.equal(out.checked, false)
  assert.equal(calls, 0)
})

test('a night that closed with no row is reported once, and only while the row is missing', () => {
  const after = Date.parse('2026-12-11T04:00:00Z') // 06:00 Cairo, window over
  const missed = W.missedNight(after, {}, ROWS)
  assert.equal(missed.hy, 1448)
  assert.equal(missed.hm, 7)
  assert.ok(missed.key)
  assert.equal(W.missedNight(after, { missedReportedFor: missed.key }, ROWS), null, 'reported once')
  assert.equal(W.missedNight(after, {}, [...ROWS, row(7, '2026-12-11')]), null, 'the row landed')
  assert.equal(W.missedNight(NIGHT, {}, ROWS), null, 'the window is still open')
})

test('one row per month, and a hand-set row beats the watcher', () => {
  const announced = normalizeMonthRow(row(7, '2026-12-11', { confirmedAt: '2026-12-10T20:00:00Z' }))
  const manual = normalizeMonthRow({ ...row(7, '2026-12-12'), sourceKind: 'manual', source: '', confirmedBy: 'admin@rafeeq.app', confirmedAt: '2026-12-10T21:00:00Z' })
  assert.equal(mergeMonthRows([manual, announced]).length, 1)
  assert.equal(mergeMonthRows([manual, announced])[0].start, '2026-12-12', 'manual wins whatever the order')
  assert.equal(mergeMonthRows([announced, manual])[0].start, '2026-12-12', 'manual wins the other way too')
  assert.equal(betterRow(announced, manual), manual)
  assert.equal(monthRow([announced, manual], 1448, 7).sourceKind, 'manual')
})

test('a row that cannot be read exactly is dropped, never repaired', () => {
  assert.equal(normalizeMonthRow({ ...row(7, '2026-02-30') }), null, 'no such day')
  assert.equal(normalizeMonthRow(row(7, '2026-12-11', { source: '' })), null, 'an announced month needs its statement')
  assert.ok(normalizeMonthRow({ ...row(7, '2026-12-11'), sourceKind: 'manual', source: '' }), 'a hand-set month does not')
  assert.equal(normalizeMonthRow({ ...row(7, '2026-12-11'), confirmedBy: '' }), null)
  assert.equal(normalizeMonthRow({ ...row(7, '2026-12-11'), hm: 13 }), null)
  assert.equal(normalizeMonthRow({ ...row(7, '2026-12-11'), source: 'http://insecure.example/x' }), null)
  assert.equal(normalizeMonthRow(null), null)
})

test('a night with no announcement ends in the hedge, not a blank, whatever the provider says', async () => {
  const { hijriForPlace } = await import('../src/utils/hijriEgypt.js')
  const { getFastingReminder, HIJRI_EDGE_LINE } = await import('../src/utils/worshipHelpers.js')
  const onlyJumada = [row(6, '2026-11-11')]
  for (const provider of ['30-6-1448', '1-7-1448']) {
    for (const day of ['2026-12-10', '2026-12-11']) {
      const resolved = hijriForPlace(day, provider, true, onlyJumada)
      assert.equal(resolved.resolved, false, `${day} is unsettled while no writer has Rajab`)
      const reminder = getFastingReminder(resolved.date, new Date(`${day}T12:00:00Z`), 'Africa/Cairo', { unresolved: true })
      // Muse 19 Dec: the hedge became a short title plus a body saying what to check, instead of one long title.
      assert.equal(reminder.title, 'راجع إعلان دار الإفتاء', `${day} ${provider} must show the hedge`)
      assert.equal(reminder.detail, 'بداية الشهر لم تُحسم بعد؛ تأكد من الإعلان قبل ما تقرر الصيام.', `${day} ${provider} must say what to check`)
      assert.equal(reminder.kind, 'boundary')
    }
  }
  const withRajab = [...onlyJumada, row(7, '2026-12-11')]
  const settled = hijriForPlace('2026-12-11', '1-7-1448', true, withRajab)
  assert.equal(settled.resolved, true)
  assert.notEqual(getFastingReminder(settled.date, new Date('2026-12-11T12:00:00Z'), 'Africa/Cairo', { unresolved: false })?.kind, 'boundary')
})

test('the first look says in one line why it read two unrelated articles', async () => {
  const pages = { 12615: '<html><body>خبر عادي</body></html>', 12614: '<html><body>خبر تاني</body></html>' }
  const fetchPage = async url => {
    if (url === W.LISTING_URL) return { text: listingHtml([12615, 12614]), url }
    return { text: pages[Number(String(url).split('/').pop())], url }
  }
  const first = await W.readStatement({ now: NIGHT, state: {}, rows: ROWS, fetchPage })
  assert.match(first.note, /first look/)
  const later = await W.readStatement({ now: NIGHT, state: { lastSeenId: 12613 }, rows: ROWS, fetchPage })
  assert.equal(later.note, undefined, 'only the first look needs the explanation')
})
