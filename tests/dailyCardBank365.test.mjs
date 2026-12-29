// 28 Dec 2026 (main, on Ahmed's rule that a card changes without an app update): the guard for the card bank.
//
// The promise is one card a day, and the number that says whether the promise holds is how many different cards the
// days ahead actually produce. This file measures it instead of describing it: 365 days from the day the bank starts,
// 365 different cards, no day empty, no card from outside the bank, every card carrying its own source.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DAILY_CARD_BANK, DAILY_CARD_BANK_START } from '../src/data/dailyCardBank.js'
import { cardsStudio, cardsStudioProblem, BANK_MIN_DAYS } from '../src/utils/cardsStudio.js'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { dailyCardOn } from '../src/utils/dailyCards.js'

const calendar = JSON.parse(readFileSync(new URL('../src/data/calendarBank2027.json', import.meta.url), 'utf8'))
const dayMs = 86400000
const shift = (day, by) => new Date(Date.parse(day + 'T00:00:00Z') + by * dayMs).toISOString().slice(0, 10)

test('365 days ahead are 365 different cards, and no day is empty', () => {
  const days = Array.from({ length: 365 }, (_, i) => shift(DAILY_CARD_BANK_START, i))
  const cards = days.map((day) => dailyCardOn(null, day))
  const empty = days.filter((day, i) => !cards[i] || !cards[i].id)
  assert.deepEqual(empty, [], 'a day with no card')
  const ids = cards.map((card) => card.id)
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i)
  assert.deepEqual([...new Set(repeated)], [], 'a card comes back inside the year')
  assert.equal(new Set(ids).size, 365, `365 days produced ${new Set(ids).size} different cards`)
})

test('every card in the bank carries its text, its published source and the date it was read', () => {
  for (const card of DAILY_CARD_BANK) {
    assert.match(card.id, /^(quran|hadith)-[a-z0-9-]+$/, `${card.id} is not a bank card id`)
    assert.ok(String(card.body || '').trim().length > 5, `${card.id} has no text`)
    assert.ok(String(card.title || '').trim().length > 1, `${card.id} has no title`)
    assert.match(String(card.source), /^https:\/\/[^\s]+$/, `${card.id} has no published page`)
    assert.ok(String(card.attribution || '').trim().length > 1, `${card.id} does not name its source on the card`)
    assert.match(String(card.verifiedOn), /^\d{4}-\d{2}-\d{2}$/, `${card.id} does not say when the source was read`)
    if (card.id.startsWith('quran-')) {
      const [, surah, ayah] = card.id.match(/^quran-(\d{1,3})-(\d{1,3})$/) || []
      assert.equal(card.source, `https://quran.com/${surah}/${ayah}`, `${card.id} links to another verse`)
      assert.match(card.attribution, /^\(سورة .+، آية \d+\)$/, `${card.id}: the card does not name surah and ayah`)
    } else {
      assert.equal(card.kind, 'hadith', `${card.id} is a hadith and must say so`)
      assert.match(card.source, /^https:\/\/sunnah\.com\//, `${card.id} does not link to the collection`)
      assert.match(card.attribution, /^\(صحيح (البخاري|مسلم)، \d+\)$/, `${card.id}: the card does not name the collection and number`)
    }
  }
})

test('the bank module and the calendar rows are the same year, in the same order', () => {
  assert.equal(DAILY_CARD_BANK.length, calendar.days.length, 'the module and the rows disagree on the number of days')
  assert.equal(calendar.startsOn, DAILY_CARD_BANK_START)
  assert.equal(new Set(DAILY_CARD_BANK.map((card) => card.id)).size, DAILY_CARD_BANK.length, 'two days share a card')
  for (let i = 0; i < calendar.days.length; i += 1) {
    const row = calendar.days[i]
    const card = DAILY_CARD_BANK[i]
    if (row.kind === 'ayah') assert.equal(card.id, `quran-${row.surah}-${row.ayah}`, `${row.date}: the row and the card disagree`)
    else assert.equal(card.id, `hadith-bukhari-${row.ref}`, `${row.date}: the row and the card disagree`)
  }
})

test('the card on the day the bank starts is the card that was already on screen', () => {
  const deckCard = DAILY_CARD_DECK.find((card) => card.id === 'quran-39-53')
  const today = dailyCardOn(null, DAILY_CARD_BANK_START)
  assert.equal(today.id, 'quran-39-53')
  for (const field of ['title', 'body', 'attribution', 'source', 'kind', 'verifiedOn']) {
    assert.equal(today[field], deckCard[field], `the bank changed the ${field} of the card already on screen`)
  }
})

test('the dashboard bank wins when it can carry a year, and the bundled bank is the fallback', () => {
  const published = Array.from({ length: 365 }, (_, i) => ({
    id: `bank-${i + 1}`,
    title: `بطاقة ${i + 1}`,
    body: `نص البطاقة ${i + 1}`,
    attribution: '(مصدر)',
    source: 'https://quran.com/1/1',
    kind: 'devotional',
    palette: 'nile',
    published: true,
  }))
  const fromDashboard = dailyCardOn({ templates: published }, DAILY_CARD_BANK_START)
  assert.equal(fromDashboard.id, 'bank-1', 'the dashboard document did not take over the day')
  // A document that cannot carry a year does not take the year over: it would repeat itself inside it.
  const short = dailyCardOn({ templates: published.slice(0, 200) }, DAILY_CARD_BANK_START)
  assert.equal(short.id, 'quran-39-53', 'a short dashboard document replaced the year')
})

test('a personal card keeps its place and never runs two days in a row', () => {
  const mine = [{ id: 'me-1', kind: 'personal', title: 'ورق ناقص', body: 'نص', source: 'https://rafeeq-eg.pages.dev/', attribution: 'رفيق' }]
  const days = Array.from({ length: 60 }, (_, i) => shift(DAILY_CARD_BANK_START, i))
  const cards = days.map((day) => dailyCardOn(null, day, mine))
  const personalDays = cards.filter((card) => card.kind === 'personal')
  assert.ok(personalDays.length >= 3 && personalDays.length <= 5, `the personal card appeared ${personalDays.length} times in 60 days`)
  for (let i = 1; i < cards.length; i += 1) assert.notEqual(cards[i].id, cards[i - 1].id, `${days[i]}: the same card two days in a row`)
})

test('every card in the bank is marked published, and says the day it was verified', () => {
  // 29 Dec 2026: the published document carries `published` per row, and `cardsStudio` keeps
  // `published: template.published === true`. A bank built without the flag went in as 369 drafts, and
  // `dailyCardBankFor` filters on it - so the app kept its bundled 24-card rotation and the web gallery lost the bank.
  assert.equal(DAILY_CARD_BANK.length, 369)
  for (const card of DAILY_CARD_BANK) {
    assert.equal(card.published, true, `${card.id} would be saved as a draft`)
    // The reader keeps only a full ISO instant (`YYYY-MM-DDTHH:MM:SS(.sss)Z`) and drops any other shape, so a
    // date-only value would have published a row with no date at all (29 Dec 2026).
    assert.match(String(card.updatedAt || ''), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, `${card.id} carries no updatedAt instant`)
    assert.match(String(card.source || ''), /^https:\/\//, `${card.id} carries no source`)
    assert.ok(String(card.body || '').trim(), `${card.id} carries no text`)
  }
})

test('a document may carry the deck\'s own ids, of any size', () => {
  // 29 Dec 2026 (main): the deck-id refusal is gone from both sides. The app's reader dropped it (the bank carries 19
  // of those ids), and with it in place the only validator-legal bank was 350 rows - below the 365 the reader needs - so
  // the bank could never take over. The 19 rows are the same verses, same id, same text, same source (measured 19/19).
  const row = { id: 'quran-39-53', title: 'الزمر', body: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا', source: 'https://quran.com/39/53', palette: 'sand', published: true, kind: 'devotional', updatedAt: '2026-12-27T00:00:00.000Z' }
  assert.equal(cardsStudioProblem({ schemaVersion: 1, templates: [row] }), '', 'a small document carrying a deck id is accepted now')
  assert.ok(cardsStudio({ schemaVersion: 1, templates: [row] }), 'and builds')
  const year = Array.from({ length: BANK_MIN_DAYS }, (_, i) => ({ ...row, id: `quran-${i + 1}-1` }))
  year[0] = row
  const accepted = cardsStudio({ schemaVersion: 1, templates: year })
  assert.ok(accepted, 'a year bank carrying the deck\'s own verse was refused')
  assert.equal(accepted.templates.length, BANK_MIN_DAYS)
})

test('the bank threshold is the same number in the studio and in the reader', () => {
  assert.equal(BANK_MIN_DAYS, 365)
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: `bank-${i}`, title: 't', body: 'نص', source: 'https://quran.com/1/1', kind: 'devotional', palette: 'nile', published: true }))
  const start = DAILY_CARD_BANK_START
  assert.equal(dailyCardOn({ templates: rows(365) }, start).id, 'bank-0', '365 rows did not take the year over')
  assert.notEqual(dailyCardOn({ templates: rows(364) }, start).id, 'bank-0', '364 rows took the year over')
})
