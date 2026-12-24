// The ticket list on the phone, and the ticket a payment review writes.
//
// A listener on `where('uid','==',uid)` with no order and no limit streams every ticket the person
// ever wrote, for as long as the app is open. The list is capped now, at the page the message lists
// read by, and ordered by `ts` so the cap keeps the newest tickets instead of whichever page
// Firestore happens to return first.
//
// The cap started at the popup's own page, ten, and ten is too small for a support history: a staff
// reply on a ticket older than the ten newest is then invisible — not in the list, not in the unread
// badge, not in a notice — so the cap is the page the message lists use instead.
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

// The ordered branch of the tickets listener in App.jsx: the query the index is published for. The listener also
// carries a plain branch for the window before that index exists, which test 5 below covers.
function ticketQuery () {
  const app = read('../src/App.jsx')
  const at = app.indexOf('const ticketsQuery=plain')
  assert.notEqual(at, -1, 'the tickets listener still builds its query where this test reads it')
  const start = app.indexOf(": query(collection(db,'tickets')", at)
  const end = app.indexOf('return onSnapshot(ticketsQuery', at)
  assert.ok(start !== -1 && end > start, 'the ordered branch is there and ends before the listener')
  return app.slice(start, end)
}

test('the tickets list is ordered newest first and capped at the page the lists use', () => {
  const q = ticketQuery()
  assert.match(q, /where\('uid','==',uid\)/, 'the list is still the signed-in person\'s tickets')
  assert.match(q, /orderBy\('ts','desc'\)/, 'ordered by when the ticket was written, newest first')
  assert.match(q, /limit\(MESSAGES_PAGE\)/, 'capped at the page size the message lists use')
  assert.doesNotMatch(q, /limit\(\s*\d+\s*\)/, 'the cap is a shared constant, not a number of its own')
})

test('the cap is the message page, not the popup page', () => {
  const app = read('../src/App.jsx')
  assert.match(app, /export const MESSAGES_PAGE = \d+/, 'MESSAGES_PAGE is the page size the lists read by')
  assert.match(ticketQuery(), /limit\(MESSAGES_PAGE\)/, 'the ticket list takes that constant')
  assert.doesNotMatch(ticketQuery(), /POPUP_PAGE/,
    'not the popup page: ten newest tickets would hide a staff reply on an older one from the list and the badge')
  assert.doesNotMatch(app, /POPUP_PAGE/, 'and the screen no longer imports it for the tickets list')
})

test('firestore.indexes.json carries the index the ordered query needs', () => {
  const { indexes } = JSON.parse(read('../firestore.indexes.json'))
  const tickets = indexes.filter(i => i.collectionGroup === 'tickets')
  // Two queries read this collection and each keeps its own index. The web list above orders by ts; the
  // native newest-ticket read orders by updatedAt before it takes its page (Rafeeq-native
  // FirestoreTicketSource.kt at 5759f84a), so uid + updatedAt descending is declared beside it rather than
  // in place of it: 24 Dec 2026, by main's instruction.
  assert.equal(tickets.length, 2, 'the ts list and the updatedAt read each need their own index')
  const shapes = tickets.map(index => {
    assert.equal(index.queryScope, 'COLLECTION')
    return index.fields
  })
  assert.deepEqual(shapes, [
    [{ fieldPath: 'uid', order: 'ASCENDING' }, { fieldPath: 'ts', order: 'DESCENDING' }],
    [{ fieldPath: 'uid', order: 'ASCENDING' }, { fieldPath: 'updatedAt', order: 'DESCENDING' }]
  ], 'uid equality first, then ts descending for the web list and updatedAt descending for the native read')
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

test('an index that is not published yet falls back to the query the app shipped before', () => {
  const app = read('../src/App.jsx')
  const at = app.indexOf("error?.code==='failed-precondition'")
  assert.notEqual(at, -1, 'the listener answers a missing composite index')
  assert.match(app.slice(Math.max(0, at - 300), at + 260), /plainRef\.current=true;setRevision\(value=>value\+1\)/,
    'by asking again without the ordered query instead of showing an empty list')
  const plainAt = app.indexOf('const ticketsQuery=plain')
  const branch = app.slice(plainAt, app.indexOf('return onSnapshot(ticketsQuery', plainAt))
  assert.match(branch, /query\(collection\(db,'tickets'\),where\('uid','==',uid\)\)/,
    'the fallback branch is the old query: same owner, no order, no cap')
  assert.match(branch, /orderBy\('ts','desc'\),limit\(MESSAGES_PAGE\)/, 'the ordered branch keeps the cap')
  assert.match(app, /capped:!plainRef\.current/, 'and the screen is told which of the two it is showing')
  assert.match(app, /\},\[u\?\.uid,revision\]\)/, 'the fallback is a retry: the effect has no third reason to re-run')
})
