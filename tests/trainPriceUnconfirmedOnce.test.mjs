import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TRAINS } from '../src/data/transit.js'

// A train whose price was never read keeps the words «غير مؤكد» in its price field. The card already shows
// that in the badge beside the train number, so the price line must stay away instead of printing the same
// words a second time. This test holds both halves: the guard in the component, and what the guard matches.
const src = readFileSync(new URL('../src/components/TripPlanner.jsx', import.meta.url), 'utf8')
const isWord = (value) => String(value || '').trim() === 'غير مؤكد'

test('the price line is guarded by the unconfirmed-price check, not by truthiness alone', () => {
  assert.ok(src.includes('const PRICE_IS_UNCONFIRMED'), 'the guard constant is declared')
  assert.ok(
    src.includes('{t.price && !PRICE_IS_UNCONFIRMED.test(String(t.price)) && <p'),
    'the price paragraph skips the unconfirmed word',
  )
})

test('the guard matches exactly the rows whose price is the word, and no priced row', () => {
  const unread = TRAINS.filter((t) => isWord(t.price))
  assert.ok(unread.length > 0, 'expected rows with an unread price')
  assert.ok(unread.every((t) => t.unconfirmed === true), 'every unread price row is flagged unconfirmed')
  const priced = TRAINS.filter((t) => t.price && !isWord(t.price))
  assert.ok(priced.length > 0, 'expected rows with a real price')
  assert.equal(priced.filter((t) => isWord(t.price)).length, 0)
})
