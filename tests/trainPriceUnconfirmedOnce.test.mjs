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

// 20 December 2026: the badge's wording moved from «غير مؤكد» to «السعر: راجع الشركة», and this test pinned the old
// sentence. The question that matters is not which words the badge uses but whether an unconfirmed row shows a price:
// it must not, or the price reads as confirmed to whoever is looking at it. So the badge is asked for a marker, and the
// data is asked whether any unconfirmed row would reach the price paragraph at all (Ahmed, 20 Dec 2026).
test('an unconfirmed row shows no price, and its badge says where to check', () => {
  assert.ok(src.includes('const PRICE_IS_UNCONFIRMED'), 'the guard constant is declared')
  assert.ok(
    src.includes('{t.price && !PRICE_IS_UNCONFIRMED.test(String(t.price)) && <p'),
    'the price paragraph skips the unconfirmed word',
  )
  assert.ok(src.includes('{t.unconfirmed && <span'), 'the badge is still rendered for an unconfirmed row')
  assert.match(src, /ts\('السعر: راجع الشركة'\)/, 'the badge says where the price has to be checked')
  // The data side of the same question: every unconfirmed row carries the word, so none of them reaches the price
  // paragraph, and every row that does carry a price is a row the card treats as confirmed.
  const UNCONFIRMED_WORD = /^\s*غير مؤكد\s*$/
  for (const t of TRAINS.filter((row) => row.unconfirmed)) {
    assert.match(String(t.price), UNCONFIRMED_WORD, `unconfirmed row ${t.no} would print a price: ${t.price}`)
  }
  for (const t of TRAINS.filter((row) => !UNCONFIRMED_WORD.test(String(row.price)))) {
    assert.ok(!t.unconfirmed, `priced row ${t.no} is flagged unconfirmed, so the badge and the price disagree`)
  }
})

test('every train row carries either a real price or the word, never nothing', () => {
  assert.equal(empty.length, 0, 'no train row has an empty price field')
  assert.equal(unread.length + priced.length, TRAINS.length)
})

// The snapshot below is pinned on purpose. If a data update moves rows between the two price classes,
// this test has to stop the update and make someone say whether the move was intended. The message is
// written for that person: they do not have to read this file or ask anyone what failed.
const SNAPSHOT = { rows: 801, word: 557, priced: 244 }
const PINNED_ON = '17 Dec 2026'

test('the two price classes are still the ones the data had when this test was written', () => {
  const now = { rows: TRAINS.length, word: unread.length, priced: priced.length }
  assert.deepEqual(
    now,
    SNAPSHOT,
    `src/data/transit.js now holds different price classes than it did on ${PINNED_ON}.\n` +
      `Measured now: ${now.rows} train rows · ${now.word} with the words «غير مؤكد» · ${now.priced} with a real price.\n` +
      `Pinned on ${PINNED_ON}: ${SNAPSHOT.rows} train rows · ${SNAPSHOT.word} with the words «غير مؤكد» · ${SNAPSHOT.priced} with a real price.\n` +
      `So at least one row changed class (a price was read, or a price became unread, or a row was added or removed).\n` +
      `If that change to the data was intended, update SNAPSHOT in tests/trainPriceUnconfirmedOnce.test.mjs to the numbers measured now.\n` +
      `If it was not intended, restore the rows in src/data/transit.js instead of changing the numbers.`,
  )
})

test('a word price always means the row is flagged unconfirmed, and a real price never is', () => {
  const unreadNotFlagged = unread.filter((t) => t.unconfirmed !== true)
  const pricedFlagged = priced.filter((t) => t.unconfirmed)
  assert.deepEqual(unreadNotFlagged.map((t) => t.no), [], 'word rows without the unconfirmed flag')
  assert.deepEqual(pricedFlagged.map((t) => t.no), [], 'priced rows carrying the unconfirmed flag')
})
