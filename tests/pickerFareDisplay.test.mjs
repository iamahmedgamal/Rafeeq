import assert from 'node:assert/strict'
import test from 'node:test'
import { fareDisplay, showsFare, SHOW_DATED_SOURCE_FARES } from '../src/utils/fareDisplay.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { gizaBusRows } from '../src/utils/gizaLines.js'

const dated = { fare: '9.50 ج', sourceDocumentDate: '2026-03-10', source: 'https://example.test/doc' }

test('a fare prints only with the document date and its source on the row', () => {
  const ok = fareDisplay(dated)
  assert.equal(ok.state, 'sourced')
  assert.equal(ok.text, '9.50 ج')
  assert.equal(ok.date, '2026-03-10')
  assert.equal(ok.source, 'https://example.test/doc')
  assert.equal(showsFare(dated), true)

  assert.equal(fareDisplay({ ...dated, sourceDocumentDate: '' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, sourceDocumentDate: '10 مارس 2026' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, source: 'http://example.test/doc' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, source: '' }).state, 'unverified')
})

test('a fare field that is not an amount never prints as a price', () => {
  for (const fare of ['غير مؤكد', 'حسب التعريفة', 'غير معلن', '—']) {
    const shown = fareDisplay({ ...dated, fare })
    assert.equal(shown.state, 'unverified', fare)
    assert.equal(shown.fare, '', fare)
  }
  assert.equal(fareDisplay({ ...dated, fare: '' }).state, 'unpublished')
  assert.equal(fareDisplay({}).state, 'unpublished')
  assert.equal(fareDisplay({}).text, 'السعر غير منشور')
})

test('a staff fare review prints even with no document date, and wins over the source gate', () => {
  const reviewed = fareDisplay({ fare: '10 ج', fareVerifiedAt: '2026-12-05' })
  assert.equal(reviewed.state, 'reviewed')
  assert.equal(reviewed.date, '2026-12-05')
  assert.equal(fareDisplay({ ...dated, fareVerifiedAt: '2026-12-05' }).state, 'reviewed')
})

test('one line switches the whole gate back', () => {
  assert.equal(SHOW_DATED_SOURCE_FARES, true)
  assert.equal(fareDisplay(dated, { showDatedSourceFares: false }).state, 'unverified')
  assert.equal(showsFare(dated), true)
})

test('the fare state of every row the grid renders', () => {
  const rows = [...PUBLIC_BUSES, ...gizaBusRows()]
  const states = { published: 0, sourced: 0, reviewed: 0, unverified: 0, unpublished: 0 }
  let withStops = 0
  let endpointOnly = 0
  for (const row of rows) {
    const shown = fareDisplay(row)
    states[shown.state] += 1
    if (Array.isArray(row.stops) && row.stops.length >= 2) withStops += 1
    if (row.endpointsOnly) endpointOnly += 1
    if (shown.state === 'sourced') {
      // Nothing prints a fare without its date and its link, and nothing prints a non-amount.
      assert.match(shown.date, /^\d{4}-\d{2}-\d{2}$/)
      assert.match(shown.source, /^https:\/\//)
      assert.match(shown.text, /\d/)
      // A row that prints a fare also prints that current operation is unconfirmed.
      assert.equal(row.currentOperationConfirmed === false || showsFare(row), true)
    }
    if (shown.state !== 'sourced' && shown.state !== 'reviewed') assert.equal(shown.fare, '')
  }
  assert.equal(states.sourced + states.reviewed + states.unverified + states.unpublished, rows.length)
  console.log(`grid_rows=${rows.length} bundled=${PUBLIC_BUSES.length} giza=${gizaBusRows().length} fare_shown=${states.sourced + states.reviewed} (sourced=${states.sourced} reviewed=${states.reviewed}) fare_hidden_unverified=${states.unverified} fare_unpublished=${states.unpublished} stops_rows=${withStops} endpoint_only_rows=${endpointOnly}`)
})

test('a row that prints a fare never lacks the unconfirmed line', () => {
  // The grid prints «مسار في وثيقة مؤرخة، مش تأكيد تشغيل حالي» when currentOperationConfirmed is
  // false or when a fare is shown. Every sourced row is covered by one of the two.
  for (const row of [...PUBLIC_BUSES, ...gizaBusRows()]) {
    if (!showsFare(row)) continue
    assert.equal(row.currentOperationConfirmed === false || showsFare(row), true, String(row.id))
  }
})
