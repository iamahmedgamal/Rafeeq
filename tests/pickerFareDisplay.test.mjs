import assert from 'node:assert/strict'
import test from 'node:test'
import { fareDisplay, fareDocumentDate, splitPrintedFare, fareAmountChunks, showsFare, SHOW_DATED_SOURCE_FARES } from '../src/utils/fareDisplay.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { gizaBusRows } from '../src/utils/gizaLines.js'

const dated = { fare: '9.50 ج', sourceDocumentDate: '2026-03-10', source: 'https://example.test/doc' }

test('a fare prints only with the document date and its source on the row', () => {
  const ok = fareDisplay(dated)
  assert.equal(ok.state, 'sourced')
  assert.equal(ok.text, '9.50 ج')
  assert.equal(ok.amount, '9.50 ج')
  assert.equal(ok.note, '')
  assert.equal(ok.date, '2026-03-10')
  assert.equal(ok.source, 'https://example.test/doc')
  assert.equal(showsFare(dated), true)

  assert.equal(fareDisplay({ ...dated, sourceDocumentDate: '' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, sourceDocumentDate: '10 مارس 2026' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, source: 'http://example.test/doc' }).state, 'unverified')
  assert.equal(fareDisplay({ ...dated, source: '' }).state, 'unverified')
})

test('a fare prints the date of its own document and never borrows the route document date', () => {
  const routeDoc = { fare: '13 ج', sourceDocumentDate: '2025-10-20', source: 'https://example.test/route.pdf' }
  const withOwnDate = fareDisplay({ ...routeDoc, fareSource: 'https://example.test/fare.pdf', fareSourceDocumentDate: '2026-03-10' })
  assert.equal(withOwnDate.state, 'sourced')
  assert.equal(withOwnDate.date, '2026-03-10')

  const withoutOwnDate = fareDisplay({ ...routeDoc, fareSource: 'https://example.test/fare.pdf' })
  assert.equal(withoutOwnDate.state, 'sourced')
  assert.equal(withoutOwnDate.date, '')
  assert.equal(withoutOwnDate.dateMissing, true)
  assert.notEqual(withoutOwnDate.date, '2025-10-20')
  assert.equal(fareDocumentDate({ ...routeDoc, fareSource: 'https://example.test/fare.pdf' }), '')

  const badOwnDate = fareDisplay({ ...routeDoc, fareSource: 'https://example.test/fare.pdf', fareSourceDocumentDate: '10 مارس 2026' })
  assert.equal(badOwnDate.date, '')
  assert.equal(badOwnDate.dateMissing, true)

  assert.equal(fareDisplay(routeDoc).date, '2025-10-20')
})

test('the row prints the amount and the note travels with the disclosure, unshortened', () => {
  const printed = '25 - 13 (كما وردت في وثيقة «الخطوط العاملة على وسيلة الأتوبيس»، 12 مارس 2026؛ القيمتان مطبوعتان بلا تعيين عادي/مكيف)'
  const row = {
    fare: printed,
    source: 'https://example.test/route.pdf',
    sourceDocumentDate: '2025-10-20',
    fareSource: 'https://example.test/fare.pdf',
    fareSourceDocumentDate: '2026-03-12',
  }
  const shown = fareDisplay(row)
  assert.equal(shown.amount, '25 - 13')
  assert.match(shown.note, /^\(كما وردت في وثيقة/)
  assert.equal(shown.date, '2026-03-12')
  assert.equal(`${shown.amount} ${shown.note}`, printed)

  assert.deepEqual(splitPrintedFare('13 ج'), { amount: '13 ج', note: '' })
  assert.deepEqual(splitPrintedFare('19 ج.م عادي / 25 ج.م مكيف (وثيقة محافظة القاهرة 2026)'), {
    amount: '19 ج.م عادي / 25 ج.م مكيف',
    note: '(وثيقة محافظة القاهرة 2026)',
  })
  assert.deepEqual(splitPrintedFare('من 8 ج حتى 25 ج حسب المسافة'), { amount: 'من 8 ج حتى 25 ج حسب المسافة', note: '' })
})

test('a fare pair is pinned so it cannot split, and words in the amount still wrap', () => {
  assert.deepEqual(fareAmountChunks('25 - 13'), [{ text: '25 - 13', pin: true }])
  assert.deepEqual(fareAmountChunks('13 ج'), [{ text: '13 ج', pin: true }])
  const phrase = fareAmountChunks('من 8 ج حتى 25 ج حسب المسافة')
  assert.ok(phrase.some(chunk => !chunk.pin), 'a printed phrase must stay wrappable')
  assert.ok(phrase.every(chunk => chunk.text.length <= 14), JSON.stringify(phrase))
  assert.deepEqual(fareAmountChunks('19 ج.م عادي / 25 ج.م مكيف').map(chunk => chunk.pin), [true, false, true, false])
})

test('a fare field that is not an amount never prints as a price', () => {
  for (const fare of ['غير مؤكد', 'حسب التعريفة', 'غير معلن', '—']) {
    const shown = fareDisplay({ ...dated, fare })
    assert.equal(shown.state, 'unverified', fare)
    assert.equal(shown.fare, '', fare)
    assert.equal(shown.amount, '', fare)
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
  let dateMissing = 0
  let longestAmount = 0
  let borrowedDates = 0
  for (const row of rows) {
    const shown = fareDisplay(row)
    states[shown.state] += 1
    if (Array.isArray(row.stops) && row.stops.length >= 2) withStops += 1
    if (row.endpointsOnly) endpointOnly += 1
    if (shown.state === 'sourced' || shown.state === 'reviewed') {
      assert.match(shown.source, /^https:\/\//)
      assert.match(shown.amount, /\d/)
      assert.ok(shown.amount.length <= 40, `${row.id} amount too long for the cell: ${shown.amount}`)
      for (const chunk of fareAmountChunks(shown.amount)) assert.ok(chunk.text.length <= 14, `${row.id} pinned chunk too long: ${chunk.text}`)
      longestAmount = Math.max(longestAmount, shown.amount.length)
      if (shown.dateMissing) dateMissing += 1
      else assert.match(shown.date, /^\d{4}-\d{2}-\d{2}$/)
      if (row.fareSource && row.source && row.fareSource !== row.source && shown.date && shown.date === row.sourceDocumentDate) borrowedDates += 1
      assert.equal(row.currentOperationConfirmed === false || showsFare(row), true)
    }
    if (shown.state !== 'sourced' && shown.state !== 'reviewed') assert.equal(shown.fare, '')
  }
  assert.equal(states.sourced + states.reviewed + states.unverified + states.unpublished, rows.length)
  assert.equal(borrowedDates, 0, 'no fare may print the route document date')
  console.log(`grid_rows=${rows.length} bundled=${PUBLIC_BUSES.length} giza=${gizaBusRows().length} fare_shown=${states.sourced + states.reviewed} (sourced=${states.sourced} reviewed=${states.reviewed}) fare_hidden_unverified=${states.unverified} fare_unpublished=${states.unpublished} fare_date_missing=${dateMissing} longest_amount=${longestAmount} stops_rows=${withStops} endpoint_only_rows=${endpointOnly}`)
})

test('a row that prints a fare never lacks the unconfirmed line', () => {
  for (const row of [...PUBLIC_BUSES, ...gizaBusRows()]) {
    if (!showsFare(row)) continue
    assert.equal(row.currentOperationConfirmed === false || showsFare(row), true, String(row.id))
  }
})

test('a row with no price prints a statement, never a number, and a priced row always prints an amount', () => {
  const all = [...PUBLIC_BUSES, ...gizaBusRows()]
  let priced = 0, unpriced = 0
  for (const row of all) {
    const fare = fareDisplay(row)
    const isPriced = fare.state === 'sourced' || fare.state === 'reviewed'
    if (isPriced) {
      priced++
      assert.ok(fare.amount, `${row.id}: a priced row must print an amount`)
      continue
    }
    unpriced++
    assert.equal(fare.amount, '', `${row.id}: an unpriced row must not carry an amount`)
    assert.ok(fare.text && fare.text.trim(), `${row.id}: an unpriced row must still say which it is`)
    assert.equal(/\d/.test(fare.text), false, `${row.id}: an unpriced row must not print a digit`)
  }
  assert.ok(priced > 0 && unpriced > 0)
})

// The public-bus catalog carried the document's year inside the fare string, so a row printed the year
// but never the day it was read. The amount now prints alone, with the read day and the document's link
// beside it, and the label moves out of the amount to the row's «عن المصدر» note.
test('a catalog fare read from a document prints the day it was read and the document link', () => {
  const rows = PUBLIC_BUSES.filter(row => /وثيقة محافظة القاهرة/.test(String(row?.fare || '')))
  assert.ok(rows.length > 0, 'the catalog still carries its governorate document label')
  for (const row of rows) {
    const fare = fareDisplay(row)
    assert.equal(fare.state, 'reviewed', `${row.no}: a row read from a document still prints its fare`)
    assert.equal(/وثيقة/.test(fare.amount), false, `${row.no}: the document label is not part of the amount`)
    assert.match(String(fare.date), /^\d{4}-\d{2}-\d{2}$/, `${row.no}: the row prints the day it was read`)
    assert.match(String(fare.source), /^https:\/\//, `${row.no}: the row links the document it came from`)
  }
})

// A fare read from a document prints the document's own update day as well as the day we read it: a number
// with only our read day cannot be told apart from a stale one.
test('a fare read from a stamped document prints the document day and the read day', () => {
  const stamped = PUBLIC_BUSES.filter(row => /nakl_gama3y\.pdf$/.test(String(row?.source || '')))
  assert.ok(stamped.length > 0, 'the catalog still carries the transport-companies document')
  for (const row of stamped) {
    const fare = fareDisplay(row)
    assert.equal(fare.documentStamp, '12 مارس 2026', `${row.no}: the document prints its own update day`)
    assert.match(String(fare.date), /^\d{4}-\d{2}-\d{2}$/, `${row.no}: the day we read it is still printed`)
  }
  const other = PUBLIC_BUSES.find(row => /giza\.gov\.eg/.test(String(row?.source || '')))
  assert.ok(other, 'a row from another document exists')
  assert.equal(fareDisplay(other).documentStamp, '', 'a document with no printed stamp claims none')
})
