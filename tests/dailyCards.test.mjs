// البطاقة اليومية: كل يوم بطاقة مختلفة من ديك محمّل مع التطبيق، وكل بطاقة ليها مصدر منشور،
// والسجل بيقرا أيام حقيقية بس. الملف ده بيقفل التلاتة: الاختيار اليومي، المصدر، والسجل.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DAILY_CARD_DECK, DAILY_CARD_ROTATION } from '../src/data/dailyCardDeck.js'
import { DAILY_CARD_BANK, DAILY_CARD_BANK_START } from '../src/data/dailyCardBank.js'
import { cairoDay, dailyCardById, dailyCardLibrary, dailyCardOn, dailyCardReminders, normalizeDailyCards } from '../src/utils/dailyCards.js'
import { dailyCardHistory, readDailyCardLog, recordDailyCard } from '../src/utils/dailyCardLog.js'
import { rotationPool } from '../src/utils/dailyCardRotation.js'
import { CARD_PALETTES, STARTER_CARDS, cardsStudio } from '../src/utils/cardsStudio.js'
import { SERVICE_RESEARCH } from '../src/data/serviceResearch.js'
import { BUILTIN } from '../src/data/services.js'
import fs from 'node:fs'
import { arDate } from '../src/utils/dateFormat.js'

const memory = () => {
  const map = new Map()
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)) }
}
const shift = (day, by) => new Date(Date.parse(day + 'T00:00:00Z') + by * 86400000).toISOString().slice(0, 10)

test('the rotation and the gallery carry only shareable cards, and the fee/paperwork cards stay in the deck as data', () => {
  // أحمد، 10 ديسمبر 2026: «بطاقة اليوم مش أخبار». البطاقة اللي الناس بتحفظها وبتنزّلها ستوري آية أو دعاء أو
  // نصيحة عامة. بطاقات الرسوم والأوراق الحكومية بتفضل في الكتالوج (المعرض والبحث) وبتخرج من الدورة،
  // فمفيش يوم بيطبع «الحد الأدنى لأجر الاشتراك» ولا «الأوراق المطلوبة».
  assert.ok(DAILY_CARD_DECK.length >= 50, 'the catalogue still covers weeks, not a week')
  const pool = rotationPool(DAILY_CARD_ROTATION)
  assert.ok(pool.length > 0, 'the rotation is not empty')
  for (const card of pool) {
    assert.ok(!/^(fee|doc)-/.test(card.id), `${card.id} is a data card and must not rotate`)
    assert.notEqual(card.kind, 'information', `${card.id} is an information card and must not rotate`)
  }
  // 28 Dec 2026 (main): the daily card is a calendar now, not a rotation - a year of cards, one per day, and the
  // dashboard's copy of the year first with the bundled bank as the fallback. So the days ahead walk the bank, and a
  // card from outside the bank never appears.
  const bank = DAILY_CARD_BANK
  const bankIds = new Set(bank.map(card => card.id))
  const seen = new Set()
  for (let i = 0; i < bank.length; i += 1) seen.add(dailyCardOn(null, shift(DAILY_CARD_BANK_START, i)).id)
  assert.deepEqual([...seen].sort(), [...bankIds].sort(), 'كل بطاقة في البنك بتطلع، ومفيش بطاقة من برة البنك')
  for (const card of bank) {
    assert.ok(!/^(fee|doc)-/.test(card.id), `${card.id} is a data card and must not rotate`)
    assert.notEqual(card.kind, 'information', `${card.id} is an information card and must not rotate`)
  }
  // 27 Dec 2026 (Ahmed, via main): «كروت الرسوم والأوراق تختفي من المعرض كمان» — the gallery offers verses,
  // duas, advice and hadith only. The fee/paperwork cards stay in the deck as service reference, not as a card
  // to swipe through, so the library is now exactly the rotation.
  const catalogue = dailyCardLibrary(null)
  assert.equal(catalogue.length, DAILY_CARD_ROTATION.length, 'the gallery library is the rotation, nothing else')
  assert.equal(catalogue.filter(card => /^(fee|doc)-/.test(card.id)).length, 0, 'no fee or paperwork card is offered as a card')
})

test('every deck card names a published page and the date it was read, and no card carries a bare figure', () => {
  const ids = new Set()
  for (const card of DAILY_CARD_DECK) {
    assert.match(card.id, /^[a-z0-9-]{1,60}$/, `${card.id} is not a safe id`)
    assert.ok(!ids.has(card.id), `${card.id} is repeated in the deck`)
    ids.add(card.id)
    assert.ok(card.title.trim().length > 1 && card.body.trim().length > 1, `${card.id} is missing its text`)
    assert.ok(card.attribution.trim().length > 1, `${card.id} is missing its attribution`)
    assert.match(card.source, /^https:\/\/[^\s]+$/, `${card.id} has no published page`)
    assert.match(card.verifiedOn, /^\d{4}-\d{2}-\d{2}$/, `${card.id} does not say when the page was read`)
    assert.ok(Object.hasOwn(CARD_PALETTES, card.palette), `${card.id} uses an unknown palette`)
    if (/^https:\/\/quran\.com\//.test(card.source)) {
      const [, surah, ayah] = card.id.match(/^quran-(\d{1,3})-(\d{1,3})$/) || []
      assert.equal(card.source, `https://quran.com/${surah}/${ayah}`, `${card.id} links to another verse`)
      assert.doesNotMatch(card.body, /[0-9\u0660-\u0669]/, `${card.id} carries a figure with no source beside it`)
    } else {
      // A fee or a paper from the app data: the card itself has to show the page and the date it was read.
      // 27 Dec 2026: the read date left the attribution - that field names the source only - and stays on the card as
      // verifiedOn, which is what this line checks now.
      assert.match(String(card.verifiedOn || ''), /^\d{4}-\d{2}-\d{2}$/, `${card.id} does not carry its read date`)
      assert.ok(!card.attribution.includes('قراءة'), `${card.id} prints the read date in the attribution`)
      assert.doesNotMatch(card.body, /[\u0660-\u0669]/, `${card.id} writes its figure in Arabic-Indic digits`)
    }
  }
})

test('the card changes every day, stays the same all day, and does not depend on the published settings', () => {
  const day = '2026-12-08'
  const empty = { templates: [] }
  assert.equal(dailyCardOn(empty, day).id, dailyCardOn(null, day).id, 'the day decides the card, not the settings')
  assert.equal(dailyCardOn(empty, day).id, dailyCardOn(empty, day).id)
  assert.notEqual(dailyCardOn(empty, day).id, dailyCardOn(empty, shift(day, -1)).id, 'today is not yesterday')
  assert.notEqual(dailyCardOn(empty, day).id, dailyCardOn(empty, shift(day, 1)).id, 'today is not tomorrow')
  assert.equal(dailyCardOn(empty, 'not-a-day'), null)
})

test('a published pin still wins inside its own window, and a draft cannot be pinned', () => {
  const templates = [...STARTER_CARDS, { ...STARTER_CARDS[0], id: 'draft', published: false }]
  const daily = { pin: 'check-the-source', from: '2026-12-06', through: '2026-12-09', hour: 12, interval: 1, notices: true }
  assert.equal(dailyCardOn({ templates, daily }, '2026-12-08').id, 'check-the-source')
  assert.notEqual(dailyCardOn({ templates, daily }, '2026-12-10').id, 'check-the-source', 'the pin ends with its window')
  assert.equal(normalizeDailyCards({ ...daily, pin: 'draft' }, templates), null)
})

test('the gallery library is the rotation plus published cards, and never a draft', () => {
  const templates = [...STARTER_CARDS, { ...STARTER_CARDS[1], id: 'hidden', published: false }]
  const library = dailyCardLibrary({ templates })
  assert.equal(library.length, DAILY_CARD_ROTATION.length + STARTER_CARDS.length)
  assert.ok(library.some(row => row.id === DAILY_CARD_ROTATION[0].id))
  assert.ok(!library.some(row => row.id === 'hidden'))
  assert.equal(new Set(library.map(row => row.id)).size, library.length, 'no card is listed twice')
})

test('the history is only the days that were actually served, newest first, never a computed past', () => {
  const storage = memory()
  assert.deepEqual(dailyCardHistory('2026-12-08', { storage }), [], 'a fresh install has no past cards to show')

  const card = DAILY_CARD_DECK[3]
  recordDailyCard('2026-12-05', card, { storage, now: Date.parse('2026-12-05T09:00:00Z') })
  recordDailyCard('2026-12-07', card, { storage, now: Date.parse('2026-12-07T09:00:00Z') })
  recordDailyCard('2026-12-08', card, { storage, now: Date.parse('2026-12-08T09:00:00Z') })

  const history = dailyCardHistory('2026-12-08', { storage })
  assert.deepEqual(history.map(row => row.day), ['2026-12-07', '2026-12-05'], 'today is not in the past list, and no day is invented')
  assert.equal(history[0].card.title, card.title, 'the row keeps the card that was actually shown')
  assert.deepEqual(dailyCardHistory('2026-12-06', { storage }).map(row => row.day), ['2026-12-05'])
})

test('a day is written once, a future day is refused, and a broken log reads as empty', () => {
  const storage = memory()
  const first = DAILY_CARD_DECK[0]
  const other = DAILY_CARD_DECK[1]
  const now = Date.parse('2026-12-08T09:00:00Z')
  recordDailyCard('2026-12-08', first, { storage, now })
  recordDailyCard('2026-12-08', other, { storage, now })
  assert.equal(readDailyCardLog(storage).length, 1)
  assert.equal(readDailyCardLog(storage)[0].card.id, first.id, 'the card the user first saw is the one recorded')

  recordDailyCard('2026-12-20', other, { storage, now })
  assert.ok(!readDailyCardLog(storage).some(row => row.day === '2026-12-20'), 'a day that has not happened is not logged')

  storage.setItem('rfq_daily_card_log', '{not json')
  assert.deepEqual(readDailyCardLog(storage), [])
})

test('the daily reminder routes to the same card the screen shows', () => {
  const config = { templates: STARTER_CARDS, daily: { notices: true, hour: 12, interval: 1 } }
  const now = Date.parse('2026-12-08T06:00:00Z')
  const items = dailyCardReminders(config, now)
  assert.ok(items.length > 0)
  for (const item of items) assert.equal(item.extra.cardId, dailyCardOn(config, item.key).id)
  assert.equal(cairoDay(Date.parse('2026-11-20T22:15:00Z')), '2026-11-21')
})

test('the deck stays bundled and never becomes the published cardTemplates document', () => {
  // The deck is frozen in the APK and merged at render time, never published as templates. What keeps it out is that
  // nothing publishes it: the studio edits published cards, the gallery never writes settings.
  // 29 Dec 2026: the owner dropped the id rule entirely - «شرط «id مش من ids المحمّل» بيتشال خالص من الاتنين» - so the
  // studio no longer refuses the deck's own ids, and the deck now reads as valid card data rather than a refused document.
  assert.ok(cardsStudio({ schemaVersion: 1, templates: DAILY_CARD_DECK }), 'the deck is valid card data, not a refused document')
  assert.equal(dailyCardLibrary({ templates: [] }).length, DAILY_CARD_ROTATION.length, 'the deck still renders with an empty published doc')
  const admin = fs.readFileSync(new URL('../src/admin/AdminCardsStudio.jsx', import.meta.url), 'utf8')
  assert.ok(!/dailyCardLibrary|DAILY_CARD_DECK/.test(admin), 'the studio edits published cards only, never the bundled deck')
  const gallery = fs.readFileSync(new URL('../src/components/CardsGallery.jsx', import.meta.url), 'utf8')
  assert.ok(!/publish_settings|adminApi|setDoc|updateDoc/.test(gallery), 'the gallery never writes the deck back to settings')
})

const latinDigits = value => String(value).replace(/[\u0660-\u0669]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

test('every fee card carries the figure and the read date of one data row, never a total added up by hand', () => {
  const services = new Map(BUILTIN.map(service => [service.id, service]))
  const rows = []
  for (const [id, list] of Object.entries(SERVICE_RESEARCH)) {
    const service = services.get(id)
    if (!service) continue
    for (const row of list) for (const option of row.options || []) {
      if (option.feeState !== 'official' || !(option.feeEgp > 0)) continue
      rows.push({
        fee: String(option.feeEgp).replace(/\.0+$/, ''),
        parts: Array.isArray(option.feeParts) && option.feeParts.length > 1 ? option.feeParts.map(part => String(part.amount).replace(/\.0+$/, '')) : null,
        source: option.source || service.sourceUrl,
        readOn: service.feesReadAt || option.checkedAt
      })
    }
  }
  const fees = DAILY_CARD_DECK.filter(card => card.id.startsWith('fee-'))
  assert.ok(fees.length >= 20, `the deck carries ${fees.length} official fees, not the whole fee table`)
  const dataFees = new Set(rows.map(row => row.fee))
  const publishedParts = new Set(rows.flatMap(row => row.parts || []))
  for (const card of fees) {
    // الرقم اللي البطاقة بتقوله هو اللي بعد «=» في حالة الجمع، وأول رقم في حالة الرقم الواحد.
    const shown = card.body.includes('=') ? (card.body.match(/=\s*(\d+(?:\.\d+)?)/) || [])[1] : (card.body.match(/\d+(?:\.\d+)?/) || [])[0]
    const row = rows.find(row => row.source === card.source && row.readOn === card.verifiedOn && row.fee === shown)
    assert.ok(row, `${card.id} publishes a figure or a read date that no data row carries`)
    assert.equal(card.verifiedOn, row.readOn, `${card.id} does not say when the page was read`)
    assert.ok(!card.attribution.includes('قراءة'), `${card.id} prints the read date in the attribution`)
    // الرقم يا إما صف واحد منشور، يا إما جمع مكتوب بعناصره. الجمع ما ينفعش يتنكر في شكل «المعلن على صفحة الجهة».
    if (card.body.includes('+')) {
      assert.ok(row.parts, `${card.id} adds figures that the data does not carry as published parts`)
      for (const part of row.parts) assert.ok(card.body.includes(part), `${card.id} leaves out the part ${part}`)
      assert.match(card.body, new RegExp(`=\\s*${row.fee.replace('.', '\\.')}\\s*جنيه`), `${card.id} does not show the total after its parts`)
      assert.doesNotMatch(card.body, /الرسم المعلن على صفحة الجهة/, `${card.id} calls a sum a published figure`)
    } else {
      assert.equal(row.parts, null, `${card.id} hides a sum behind a single published figure`)
    }
    for (const figure of card.body.match(/\d+(?:\.\d+)?/g) || []) {
      assert.ok(dataFees.has(figure) || publishedParts.has(figure), `${card.id} shows ${figure}, which is not a fee in the data`)
    }
  }
})

test('every required-papers card quotes the page and the papers the data lists for that service', () => {
  const byPage = new Map()
  for (const service of BUILTIN) {
    if (!service.sourceUrl || !service.checkedAt) continue
    const key = `${service.sourceUrl}|${service.checkedAt}`
    byPage.set(key, [...(byPage.get(key) || []), service])
  }
  const docs = DAILY_CARD_DECK.filter(card => card.id.startsWith('doc-'))
  assert.ok(docs.length >= 20, `the deck carries ${docs.length} papers cards`)
  for (const card of docs) {
    const services = byPage.get(`${card.source}|${card.verifiedOn}`) || []
    assert.ok(services.length, `${card.id} points at a page and a read date the data does not carry`)
    assert.match(String(card.verifiedOn || ''), /^\d{4}-\d{2}-\d{2}$/, `${card.id} does not say when the page was read`)
    assert.ok(!card.attribution.includes('قراءة'), `${card.id} prints the read date in the attribution`)
    // 9 ديسمبر 2026: الورقة بتتطبع سطر لوحدها برقمها، والنص بيقف عند آخر جملة أو فاصلة كاملة
    // («القايمة تبقى سطور مرقّمة حقيقية، والنص مايتقصش في نص جملة»).
    const parts = card.body.split('\n').filter(part => part !== 'وغيرها على الصفحة.')
    assert.ok(parts.length > 0, `${card.id} lists nothing`)
    const listed = services.flatMap(service => service.docs.map(doc => latinDigits(doc).replace(/^\d+\s*[-.)]\s*/, '').replace(/\s+/g, ' ').trim()))
    for (const part of parts) {
      assert.match(part, /^\d+\. \S/, `${card.id} prints a paper without its own number: "${part}"`)
      const text = latinDigits(part.replace(/^\d+\.\s*/, '').replace(/…$/, ''))
      const source = listed.find(doc => doc.startsWith(text))
      assert.ok(source, `${card.id} prints "${text}", which the service page does not list`)
      // A cut that lands inside a word is what made the old line read as broken data.
      if (part.endsWith('…')) assert.ok(/^[\s،,]/.test(source.slice(text.length)), `${card.id} cuts "${text}" inside a word`)
    }
  }
})

test('no two cards share a title, so the same heading never carries two different figures', () => {
  const seen = new Map()
  for (const card of DAILY_CARD_DECK) {
    assert.ok(!seen.has(card.title), `"${card.title}" is on both ${seen.get(card.title)} and ${card.id}`)
    seen.set(card.title, card.id)
  }
})

test('only today is written to the log, so no past day can appear in the history', () => {
  const storage = memory()
  const now = Date.parse('2026-12-08T09:00:00Z')
  recordDailyCard('2026-11-01', DAILY_CARD_DECK[0], { storage, now })
  assert.deepEqual(readDailyCardLog(storage), [], 'a past day is not logged')
  assert.deepEqual(dailyCardHistory('2026-12-08', { storage }), [], 'and it cannot show up as a past card')
  recordDailyCard('2026-12-08', DAILY_CARD_DECK[0], { storage, now })
  assert.deepEqual(readDailyCardLog(storage).map(row => row.day), ['2026-12-08'], 'today still writes')
})

test('a card in the history still opens after the deck changes under it', () => {
  const storage = memory()
  const retired = { id: 'data-fees-passport-old', title: 'رسوم جواز السفر', body: 'الرسم 705 جنيه مصري.', source: 'https://moi.gov.eg/passports', attribution: 'وزارة الداخلية · قراءة 2026-12-07', kind: 'information', palette: 'nile' }
  recordDailyCard('2026-12-06', retired, { storage, now: Date.parse('2026-12-06T09:00:00Z') })
  const archive = dailyCardHistory('2026-12-08', { storage })
  assert.equal(archive.length, 1)
  const opened = dailyCardById(DAILY_CARD_DECK, archive, retired.id)
  assert.ok(opened, 'the saved card opens even though its id left the deck')
  assert.equal(opened.body, retired.body, 'it opens with the text the person actually saw')
  assert.equal(opened.palette, 'nile', 'and with the colours it was drawn in')
  recordDailyCard('2026-12-07', DAILY_CARD_DECK[2], { storage, now: Date.parse('2026-12-07T09:00:00Z') })
  const withDeckCard = dailyCardHistory('2026-12-08', { storage })
  assert.equal(dailyCardById(DAILY_CARD_DECK, withDeckCard, DAILY_CARD_DECK[2].id), DAILY_CARD_DECK[2], 'a card still in the deck opens as the deck has it today, not as the saved copy')
  assert.equal(dailyCardById(DAILY_CARD_DECK, archive, 'never-existed'), null)
})