// كل بطاقة في الديك لازم تقول صفحتها وامتى الصفحة دي اتقرت — على وش البطاقة نفسها، مش في حقل مخفي.
// ده بيشمل بطاقات الآيات: الآية ليها صفحة على quran.com، وتاريخ القراءة بيتكتب جنب اسم السورة ورقم الآية.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { arDate } from '../src/utils/dateFormat.js'

const isQuran = card => /^https:\/\/quran\.com\//.test(card.source)
const READ_DATE = /قراءة (.+)$/

test('every card shows the day its page was read', () => {
  assert.ok(DAILY_CARD_DECK.length > 0, 'the deck is empty')
  for (const card of DAILY_CARD_DECK) {
    const found = card.attribution.match(READ_DATE)
    assert.ok(found, `${card.id} does not end with the day its page was read: ${card.attribution}`)
    assert.equal(found[1], arDate(card.verifiedOn), `${card.id} shows a read date that is not the date it was verified`)
  }
})

test('a verse card keeps its surah and ayah next to the read date', () => {
  const verses = DAILY_CARD_DECK.filter(isQuran)
  assert.ok(verses.length >= 10, 'the deck lost its verse cards')
  for (const card of verses) {
    const [, surah, ayah] = card.id.match(/^quran-(\d{1,3})-(\d{1,3})$/) || []
    assert.ok(surah && ayah, `${card.id} is not a verse id`)
    assert.ok(card.attribution.split(' · ')[0].length > 2, `${card.id} lost the surah name: ${card.attribution}`)
    assert.ok(card.attribution.endsWith(`· الآية ${ayah} · قراءة ${arDate(card.verifiedOn)}`), `${card.id} lost its locator: ${card.attribution}`)
    assert.equal(card.source, `https://quran.com/${surah}/${ayah}`, `${card.id} links to another verse`)
  }
})