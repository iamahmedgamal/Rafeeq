// كل بطاقة في الديك لازم تقول صفحتها وامتى الصفحة دي اتقرت — على وش البطاقة نفسها، مش في حقل مخفي.
// ده بيشمل بطاقات الآيات: الآية ليها صفحة على quran.com، وتاريخ القراءة بيتكتب جنب اسم السورة ورقم الآية.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { arDate } from '../src/utils/dateFormat.js'

const isQuran = card => /^https:\/\/quran\.com\//.test(card.source)
const READ_DATE = /قراءة (.+)$/

test('every card carries the day its page was read, and the attribution names only the source', () => {
  // 27 Dec 2026: the deck appended «· قراءة <date>» to the attribution, so the card face printed the day we read a page
  // under a field that names the source («الرعد · الآية 28»). The date is verifiedOn, which every card still carries.
  assert.ok(DAILY_CARD_DECK.length > 0, 'the deck is empty')
  for (const card of DAILY_CARD_DECK) {
    assert.match(String(card.verifiedOn || ''), /^\d{4}-\d{2}-\d{2}$/, `${card.id} has no read date`)
    assert.ok(!READ_DATE.test(card.attribution), `${card.id} prints the read date in the attribution: ${card.attribution}`)
  }
})

test('a verse card keeps its surah and ayah next to the read date', () => {
  const verses = DAILY_CARD_DECK.filter(isQuran)
  assert.ok(verses.length >= 10, 'the deck lost its verse cards')
  for (const card of verses) {
    const [, surah, ayah] = card.id.match(/^quran-(\d{1,3})-(\d{1,3})$/) || []
    assert.ok(surah && ayah, `${card.id} is not a verse id`)
    assert.ok(card.attribution.split(' · ')[0].length > 2, `${card.id} lost the surah name: ${card.attribution}`)
    // 27 Dec 2026 (Ahmed, through main): the card names the source the way a reader says it - «(سورة البقرة، آية 152)» -
    // instead of «البقرة · الآية 152», and the line sits under the verse on the card face.
    assert.equal(card.attribution, `(سورة ${card.attribution.replace(/^\(سورة /, '').split('،')[0] || ''}، آية ${ayah})`, `${card.id} lost its locator: ${card.attribution}`)
    assert.match(card.attribution, /^\(سورة .+، آية \d+\)$/, `${card.id} does not name surah and ayah: ${card.attribution}`)
    assert.equal(card.source, `https://quran.com/${surah}/${ayah}`, `${card.id} links to another verse`)
  }
})