// The ticket list on the phone, and the ticket a payment review writes.
//
// A listener on `where('uid','==',uid)` with no order and no limit streams every ticket the person
// ever wrote, for as long as the app is open. The list is capped now, at the same page the popup
// listener uses, and ordered by `ts` so the cap keeps the newest tickets instead of whichever ten
// Firestore happens to return first.
//
// Two things have to hold for that to be true, and this file holds both:
//   1. the query says so, and takes its page size from the shared constant rather than a literal;
//   2. every ticket carries a timestamp in `ts`. Firestore sorts a string after every timestamp, so
//      one ISO string in that field pins its ticket to the top of the list for good, and pushes a
//      real newest ticket out of the ten.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// The tickets listener in App.jsx, from the collection call to the snapshot options.
function ticketQuery () {
  const app = read('../src/App.jsx')
  const at = app.indexOf("onSnapshot(query(collection(db,'tickets')")
  assert.notEqual(at, -1, 'the tickets listener is still the query this test reads')
  const end = app.indexOf('includeMetadataChanges', at)
  assert.notEqual(end, -1, 'the tickets listener still passes its options')
  return app.slice(at, end)
}

test('the tickets list is ordered newest first and capped at the popup page', () => {
  const q = ticketQuery()
  assert.match(q, /where\('uid','==',uid\)/, 'the list is still the signed-in person\'s tickets')
  assert.match(q, /orderBy\('ts','desc'\)/, 'ordered by when the ticket was written, newest first')
  assert.match(q, /limit\(POPUP_PAGE\)/, 'capped at the shared page size')
  assert.doesNotMatch(q, /limit\(\s*\d+\s*\)/, 'the cap is the shared constant, not a number of its own')
})

test('that page size is the same one the popup listener uses', () => {
  const source = read('../src/utils/inboxAnnouncements.js')
  assert.match(source, /export const POPUP_PAGE = \d+/, 'POPUP_PAGE is exported with a value')
  assert.match(source, /limit\(POPUP_PAGE\)/, 'the popup query is the query the constant was written for')
  assert.match(read('../src/App.jsx'), /import \{[^}]*POPUP_PAGE[^}]*\} from '\.\/utils\/inboxAnnouncements'/,
    'App.jsx takes the cap from that module instead of copying the number')
})

test('firestore.indexes.json carries the index the ordered query needs', () => {
  const { indexes } = JSON.parse(read('../firestore.indexes.json'))
  const tickets = indexes.filter(i => i.collectionGroup === 'tickets')
  assert.equal(tickets.length, 1, 'one tickets index, the one this query needs')
  const [index] = tickets
  assert.equal(index.queryScope, 'COLLECTION')
  assert.deepEqual(index.fields, [
    { fieldPath: 'uid', order: 'ASCENDING' },
    { fieldPath: 'ts', order: 'DESCENDING' }
  ], 'uid equality first, then ts descending: the shape of the query above')
})

test('every path that creates a ticket writes a ts', () => {
  // Each writeTicket( call site, with the payload it hands over: a ticket written without ts is a
  // ticket that sorts below every timestamped one, i.e. one the capped list never shows.
  for (const file of ['../src/App.jsx', '../src/components/Abroad.jsx']) {
    const source = read(file)
    const calls = [...source.matchAll(/writeTicket\(\{/g)]
    assert.ok(calls.length > 0, `${file} still creates tickets`)
    for (const { index } of calls) {
      // The payload is either built inline in the same call or a few lines above it; the window covers both.
      const payload = source.slice(Math.max(0, index - 4000), index + 600)
      assert.match(payload, /ts:\s*serverTimestamp\(\)/, `${file}: the ticket payload carries a ts`)
    }
  }

  // The payment review writes its own ticket through the REST writer, where the field has to be a
  // timestamp explicitly: `toFsValue` turns a string into a string.
  const review = read('../server/_paymentReview.js')
  assert.match(review, /fields\.ts = \{ timestampValue: nowIso \}/, 'the payment ticket writes ts as a timestamp')
  assert.doesNotMatch(review, /ts: nowIso, updatedAt: nowIso, sentBy/, 'and no longer writes it as an ISO string')
})
