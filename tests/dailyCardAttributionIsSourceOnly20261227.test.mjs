// 27 Dec 2026: the daily card printed «قراءة 8 ديسمبر 2026» under the verse. The attribution field names the source -
// «الرعد · الآية 28», «هيئة النقل العام» - and the studio deck was appending the day we read it, in three places: the
// devotional map, the fee cards and the document cards. The read date has its own field (verifiedOn) and stays there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { cardsStudio } from '../src/utils/cardsStudio.js'

test('no card prints a read date in the field that names the source', () => {
  const bad = DAILY_CARD_DECK.filter(card => /قراءة/.test(String(card?.attribution || '')))
  assert.deepEqual(bad.map(card => card.id), [], 'these cards carry a read date in attribution')
  const dated = DAILY_CARD_DECK.filter(card => /\d{4}-\d{2}-\d{2}|\d{1,2}\s+(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)/.test(String(card?.attribution || '')))
  assert.deepEqual(dated.map(card => card.id), [], 'these cards print a date in attribution')
})

test('the read date is still on the card, in its own field', () => {
  // Removing the date from the attribution must not remove it from the card: verifiedOn is what the studio reads to
  // order the deck and what the admin list shows.
  const withDate = DAILY_CARD_DECK.filter(card => /^\d{4}-\d{2}-\d{2}$/.test(String(card?.verifiedOn || '')))
  assert.ok(withDate.length > 0, 'no card carries verifiedOn any more')
})

test('the studio publishes the attribution as the deck states it, with no date added', () => {
  const src = cardsStudio.toString()
  assert.ok(!/attribution[^\n]*arDate/.test(src), 'the studio still appends a date to the attribution')
})
