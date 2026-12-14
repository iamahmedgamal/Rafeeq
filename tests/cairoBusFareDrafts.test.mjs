// The dashboard edits a fare and the app shows it. These tests hold the editor to the same rule as the gate: a line
// counts as changed only when someone actually changed it, and a line cannot be published without a source and a date.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CAIRO_BUS_TARIFF_LINES } from '../src/data/cairoBusTariffLines.js'
import { busFareDrafts, changedBusFareRows, draftChanged, draftProblems } from '../src/admin/busFareDrafts.js'

const today = '2026-12-09'

test('every bundled line becomes a draft that starts exactly as the document printed it', () => {
  const drafts = busFareDrafts(null)
  assert.equal(drafts.length, CAIRO_BUS_TARIFF_LINES.length)
  for (const draft of drafts) {
    assert.ok(draft.key && draft.label && draft.printed)
    assert.equal(draft.fare, draft.printed)
    assert.equal(draft.source, draft.printedSource)
    assert.equal(draft.checkedAt, '')
    assert.equal(draft.fromDashboard, false)
    assert.equal(draftChanged(draft), false, draft.label)
  }
})

test('an untouched line is never republished, and a changed one needs source and date', () => {
  const drafts = busFareDrafts(null).slice(0, 3)
  assert.deepEqual(changedBusFareRows(drafts, today), { rows: [], changed: 0, invalid: [] })
  const edited = { ...drafts[0], fare: '30 ج.م', checkedAt: '2026-12-08' }
  const result = changedBusFareRows([edited, ...drafts.slice(1)], today)
  assert.equal(result.changed, 1)
  // 9 Dec: the document stores the amount alone. The unit belongs to the screen, so «30 ج.م» typed here is
  // stored as «30» and printed back with «ج.م» by fareDisplay.
  assert.deepEqual(result.rows, [{ key: edited.key, fare: '30', source: edited.printedSource, checkedAt: '2026-12-08' }])
  assert.deepEqual(draftProblems({ ...edited, source: 'http://insecure.example/f.pdf' }, today), ['المصدر لازم رابط https'])
  assert.deepEqual(draftProblems({ ...edited, checkedAt: '' }, today), ['تاريخ القراءة لازم يوم صحيح مش في المستقبل'])
  assert.deepEqual(draftProblems({ ...edited, checkedAt: '2027-01-01' }, today), ['تاريخ القراءة لازم يوم صحيح مش في المستقبل'])
  assert.deepEqual(draftProblems({ ...edited, fare: '' }, today), ['الأجرة لازم رقم'])
})

test('a line already published from the dashboard opens with its published fare and date', () => {
  const key = CAIRO_BUS_TARIFF_LINES[0].id
  const drafts = busFareDrafts({ table: 'cairoBusTariff', rows: [{ key, fare: '30 ج.م', source: 'https://www.cairo.gov.eg/media/fares-2027.pdf', checkedAt: '2026-12-08' }] })
  const draft = drafts.find(row => row.key === key)
  assert.equal(draft.fare, '30 ج.م')
  assert.equal(draft.checkedAt, '2026-12-08')
  assert.equal(draft.fromDashboard, true)
  assert.equal(draftChanged(draft), true)
  assert.deepEqual(draftProblems(draft, today), [])
})

test('the printed table publishes whole: 149 official lines with fare, source and recorded review day', async () => {
  const { printedBusFareRows } = await import('../src/admin/busFareDrafts.js')
  const { normalizeTransitFares } = await import('../src/utils/transitFarePublication.js')
  const rows = printedBusFareRows(CAIRO_BUS_TARIFF_LINES, '2026-12-14')
  assert.equal(rows.length, 149)
  assert.equal(rows.filter(row => row.fare === '13').length, 140)
  assert.equal(rows.filter(row => row.fare === '25').length, 8)
  assert.equal(rows.filter(row => row.fare === '25 - 13').length, 1)
  for (const row of rows) {
    assert.match(row.source, /^https:\/\//)
    assert.equal(row.checkedAt, '2026-12-06')
  }
  assert.ok(normalizeTransitFares({ table: 'cairoBusTariff', rows }, '2026-12-14'))
  // A line without a recorded source or review day is left out, never repaired with an invented one.
  assert.deepEqual(printedBusFareRows([{ id: 'x', tariff: '13' }], '2026-12-14'), [])
})
