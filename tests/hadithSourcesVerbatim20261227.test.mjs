// 27 Dec 2026: «اللي متأكدش من مصدره ميتنشرش». A hadith card may only carry words that are literally in the
// collection, at the number it cites. This file makes that mechanical: every banked hadith stores the collection's
// own full text plus the span where its matn sits, so the card's body can be re-derived and diffed at any time.
import test from 'node:test'
import assert from 'node:assert/strict'
import bank from '../src/data/hadithSources.json' with { type: 'json' }
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

const strip = value => String(value).replace(/[\u200e\u200f]/g, '')

test('every banked hadith keeps the collection text and the exact span its card shows', () => {
  assert.ok(bank.entries.length > 0, 'the bank is not empty')
  for (const entry of bank.entries) {
    const [start, end] = entry.span
    assert.equal(strip(entry.fullText.slice(start, end)), strip(entry.body), `${entry.number}: the body is not the collection's words at its span`)
    assert.ok(/حَدَّثَنَا|عَنْ/.test(entry.fullText), `${entry.number}: the full hadith (with its isnad) must be stored, not just the matn`)
    assert.ok(entry.body.length < entry.fullText.length, `${entry.number}: the card carries the matn, not the chain`)
  }
})

test('every banked hadith cites its collection and number, never a bare number', () => {
  for (const entry of bank.entries) {
    assert.equal(entry.attribution, `(صحيح البخاري، ${entry.number})`, `${entry.number}: the source line is wrong`)
    assert.equal(entry.source, `https://sunnah.com/bukhari:${entry.number}`, `${entry.number}: the link does not point at the hadith`)
    assert.match(entry.verifiedOn, /^\d{4}-\d{2}-\d{2}$/)
  }
})

test('no hadith card ships unless the bank already holds its exact words', () => {
  const byBody = new Map(bank.entries.map(entry => [strip(entry.body), entry]))
  for (const card of DAILY_CARD_DECK) {
    if (card.kind !== 'hadith') continue
    const entry = byBody.get(strip(card.body))
    assert.ok(entry, `${card.id}: this hadith is not in the verified bank`)
    assert.equal(card.attribution, entry.attribution, `${card.id}: the card and the bank disagree on the source line`)
  }
})
