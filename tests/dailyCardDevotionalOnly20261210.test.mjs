import test from 'node:test'
import assert from 'node:assert/strict'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { isDevotionalDay, pickRotationCard, rotationPool } from '../src/utils/dailyCardRotation.js'

// قرار أحمد، 10 ديسمبر (بند 10، اختيار أ): أربعة أيام من كل خمسة بطاقة دينية، ويوم واحد خدمة.
// وشرطه الذي لا نقاش فيه: النص الديني كله من داتا موجودة ومتحققة (المصحف والأذكار الموثقة) بنصها
// ومصدرها. مفيش نص ديني أو نصيحة مولّدة، ولا بطاقة دينية من غير مصدر.
const pool = rotationPool(DAILY_CARD_DECK)
const days = n => Array.from({ length: n }, (_, i) => new Date(Date.parse('2026-12-10T00:00:00Z') + i * 86400000).toISOString().slice(0, 10))

test('four days in five carry a devotional card, one day in five carries a service card', () => {
  const picked = days(100).map(day => pickRotationCard(day, pool))
  const devotional = picked.filter(card => card.kind === 'devotional').length
  assert.equal(devotional, 80, `devotional days: ${devotional} of 100 — the plan is four in five`)
  assert.equal(days(5).filter(day => isDevotionalDay(day)).length, 4, 'in any five days in a row, four are devotional')
})

test('every devotional card carries the text it came from and its source', () => {
  const devotional = DAILY_CARD_DECK.filter(card => card.kind === 'devotional')
  assert.equal(devotional.length, 24, 'the devotional set is the 24 we already hold; expansion comes later and by hand')
  const missing = devotional.filter(card => !String(card.body || '').trim() || !String(card.source || '').trim() || !String(card.attribution || '').trim())
  assert.deepEqual(missing.map(card => card.id), [], 'a devotional card with no text, no source or no attribution is a card we cannot show')
})

test('no devotional card is written in the app: every one points at the mushaf or the adhkar set', () => {
  const devotional = DAILY_CARD_DECK.filter(card => card.kind === 'devotional')
  const unsourced = devotional.filter(card => !/quran\.com|sunnah|adhkar|أذكار|مصحف/i.test(String(card.source || '') + ' ' + String(card.sourceName || '')))
  assert.deepEqual(unsourced.map(card => card.id), [], 'a devotional card that names no verified source is an invented one')
})
