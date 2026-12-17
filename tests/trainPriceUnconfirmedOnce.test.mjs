import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TRAINS } from '../src/data/transit.js'

// A train whose price was never read keeps the words «غير مؤكد» in its price field. The card already shows
// that in the badge beside the train number, so the price line must stay away instead of printing the same
// words a second time.
//
// The counts below are a snapshot of today's data on purpose: a row that changes side has to be an intended
// change, not something that slipped in with a data update. What the counts protect is the relationship —
// every word row is flagged unconfirmed, and no priced row is — so the badge and the price line can never
// both claim the same train, and a priced row can never lose its price silently.
const src = readFileSync(new URL('../src/components/TripPlanner.jsx', import.meta.url), 'utf8')
const isWord = (value) => String(value || '').trim() === 'غير مؤكد'

const unread = TRAINS.filter((t) => isWord(t.price))
const priced = TRAINS.filter((t) => !isWord(t.price))
const empty = TRAINS.filter((t) => !String(t.price || '').trim())

test('the price line is guarded by the unconfirmed-price check, and the badge still carries the message', () => {
  assert.ok(src.includes('const PRICE_IS_UNCONFIRMED'), 'the guard constant is declared')
  assert.ok(
    src.includes('{t.price && !PRICE_IS_UNCONFIRMED.test(String(t.price)) && <p'),
    'the price paragraph skips the unconfirmed word',
  )
  assert.ok(
    src.includes("{t.unconfirmed && <span") && src.includes("{ts('غير مؤكد')}"),
    'the badge still prints «غير مؤكد» for an unconfirmed row',
  )
})

test('every train row carries either a real price or the word, never nothing', () => {
  assert.equal(empty.length, 0, 'no train row has an empty price field')
  assert.equal(unread.length + priced.length, TRAINS.length)
})

test('the two sides are what today\'s data says: 801 rows, 557 word, 244 priced', () => {
  assert.equal(TRAINS.length, 801)
  assert.equal(unread.length, 557)
  assert.equal(priced.length, 244)
})

test('a word price always means the row is flagged unconfirmed, and a real price never is', () => {
  const unreadNotFlagged = unread.filter((t) => t.unconfirmed !== true)
  const pricedFlagged = priced.filter((t) => t.unconfirmed)
  assert.deepEqual(unreadNotFlagged.map((t) => t.no), [], 'word rows without the unconfirmed flag')
  assert.deepEqual(pricedFlagged.map((t) => t.no), [], 'priced rows carrying the unconfirmed flag')
})
