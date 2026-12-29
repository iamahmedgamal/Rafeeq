// Regenerates src/data/calendarBank2027.json: one row per day, every row a different card.
//
// 28 Dec 2026 (main, on the owner's rule that a card changes without an app update): the bank was 365 rows for 2027
// with 24 verses used twice, and it started on 1 January, so a year counted from today ran off its front. This script
// makes the bank a real year from the day it was built: 2026-12-28 through 2027-12-31, every verse and every hadith
// used once, and the first day is the verse that is already on screen today so that the day the bank lands on changes
// no card.
//
// Nothing is invented here: verses come from the bank's own verified text (and the bundled deck, for the verse that is
// on screen today), hadiths come from src/data/hadithSources.json by number, and a row that cannot name its source is
// refused rather than written.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'))

const START = '2026-12-28'
const END = '2027-12-31'
const dayMs = 86400000
const ordinal = (day) => Math.floor(Date.parse(day + 'T00:00:00Z') / dayMs)
const dateAt = (i) => new Date(Date.parse(START + 'T00:00:00Z') + i * dayMs).toISOString().slice(0, 10)

const calendar = read('src/data/calendarBank2027.json')
const hadith = read('src/data/hadithSources.json')
const hadithByNumber = new Map(hadith.entries.map((entry) => [entry.number, entry]))

// The verse that is on the card today: taken from the deck so the card on the day the bank starts is the same card,
// same title, same read date.
const TODAY_VERSE = DAILY_CARD_DECK.find((card) => card.id === 'quran-39-53')
if (!TODAY_VERSE) throw new Error('the deck no longer holds quran-39-53')

const verses = []
const seenVerses = new Set()
const addVerse = (row) => {
  const key = `${row.surah}:${row.ayah}`
  if (seenVerses.has(key)) return
  if (!Number.isInteger(row.surah) || !Number.isInteger(row.ayah)) throw new Error('a verse row without surah and ayah')
  if (!String(row.body || '').trim()) throw new Error(`${key}: no verse text`)
  if (!String(row.ref || '').endsWith(`: ${row.ayah}`)) throw new Error(`${key}: the reference disagrees with the ayah`)
  seenVerses.add(key)
  verses.push(row)
}

addVerse({
  kind: 'ayah',
  theme: 'الرحمة',
  ref: 'سورة الزمر: 53',
  surah: 39,
  ayah: 53,
  body: TODAY_VERSE.body,
  verifiedOn: TODAY_VERSE.verifiedOn,
})
for (const row of calendar.days.filter((day) => day.kind === 'ayah')) addVerse(row)

const hadithNumbers = []
const seenHadith = new Set()
const addHadith = (number) => {
  if (seenHadith.has(number)) return
  const entry = hadithByNumber.get(number)
  if (!entry) throw new Error(`Bukhari ${number} is not in the verified bank`)
  seenHadith.add(number)
  hadithNumbers.push(number)
}
for (const row of calendar.days.filter((day) => day.kind === 'hadith')) addHadith(row.ref)
for (const entry of hadith.entries) addHadith(entry.number)

const total = ordinal(END) - ordinal(START) + 1
if (verses.length + hadithNumbers.length < total) {
  throw new Error(`only ${verses.length + hadithNumbers.length} different cards for ${total} days`)
}

// Hadith days are spread evenly across the year rather than in a block, so the year reads as verses with a hadith
// between them. The count is fixed by the two pools: every verse is used once, and hadiths fill the rest.
const hadithDays = total - verses.length
let verseAt = 0
let hadithAt = 0
const days = []
for (let i = 0; i < total; i += 1) {
  // Exactly `hadithDays` hadith days, spread by position rather than bunched: the count is what keeps every verse and
  // every hadith used once, and the spread is what stops a run of thirty hadiths in a row.
  const wantHadith = Math.floor(((i + 1) * hadithDays) / total) > Math.floor((i * hadithDays) / total)
  const date = dateAt(i)
  if (wantHadith) {
    const number = hadithNumbers[hadithAt++]
    const entry = hadithByNumber.get(number)
    days.push({ date, kind: 'hadith', theme: entry.title, ref: number, source: entry.source, attribution: entry.attribution })
  } else {
    const verse = verses[verseAt++]
    days.push({
      date,
      kind: 'ayah',
      theme: verse.theme,
      ref: verse.ref,
      surah: verse.surah,
      ayah: verse.ayah,
      body: verse.body,
      verifiedOn: verse.verifiedOn,
      source: `https://quran.com/${verse.surah}/${verse.ayah}`,
    })
  }
}

const usedVerses = days.filter((day) => day.kind === 'ayah').length
const usedHadith = days.filter((day) => day.kind === 'hadith').length
if (usedVerses !== verses.length) throw new Error(`${usedVerses} verse days for ${verses.length} verses`)
if (usedHadith !== hadithDays) throw new Error(`${usedHadith} hadith days for ${hadithDays}`)

const refs = days.map((day) => (day.kind === 'ayah' ? `ayah:${day.surah}:${day.ayah}` : `hadith:${day.ref}`))
if (new Set(refs).size !== refs.length) throw new Error('a card is used twice in the bank')

// The cards the app rotates: built here, once, from the rows above and the hadith bank, so the app never has to read
// two files and join them at runtime. A verse that is already a bundled deck card is carried over whole - same id,
// same title, same read date - so the day the bank starts shows the card that was already on screen.
const PALETTES = ['nile', 'sand', 'sea', 'night']
const deckById = new Map(DAILY_CARD_DECK.map((card) => [card.id, card]))
const cards = days.map((day, index) => {
  const palette = PALETTES[index % PALETTES.length]
  if (day.kind === 'ayah') {
    const id = `quran-${day.surah}-${day.ayah}`
    const bundled = deckById.get(id)
    if (bundled) return { ...bundled, palette: bundled.palette || palette }
    const surahName = String(day.ref).split(':')[0].trim()
    return {
      id,
      title: day.theme,
      body: day.body,
      attribution: `(${surahName}، آية ${day.ayah})`,
      source: day.source,
      kind: 'devotional',
      verifiedOn: day.verifiedOn,
      tile: `آية ${day.theme}`,
      palette,
    }
  }
  const entry = hadithByNumber.get(day.ref)
  return {
    id: `hadith-${entry.collection}-${entry.number}`,
    title: day.theme,
    body: entry.body,
    attribution: day.attribution,
    source: day.source,
    kind: 'hadith',
    verifiedOn: entry.verifiedOn,
    tile: `حديث ${day.theme}`,
    palette,
  }
})
// 29 Dec 2026 (main): a bank row that does not say it is published is a row the publisher saves as a draft.
// `cardsStudio` keeps `published: template.published === true`, so a bank built without the flag would have gone in as
// 369 drafts - and `dailyCardBankFor` filters on `published`, so the app would have stayed on its bundled 24-card
// rotation and the web gallery would have lost the bank it already shows. The flag is part of the card now, and a row
// without it fails the build instead of reaching a publisher.
//
// `updatedAt` is the day the card's text was verified, not the moment this file was written: a generated timestamp
// would make the output differ on every run, and `check:generated` compares it byte for byte.
// `updatedAt` is a full ISO instant because that is what `cardsStudio` keeps: it accepts
// `YYYY-MM-DDTHH:MM:SS(.sss)Z` and silently drops anything else, so a date-only value would have published a row with
// no date at all. The day is the verification date; the time is midnight UTC, which makes the output deterministic.
const PUBLISHED_CARDS = cards.map((card) => ({ ...card, published: true, updatedAt: `${card.verifiedOn}T00:00:00.000Z` }))
for (const card of PUBLISHED_CARDS) {
  if (card.published !== true) throw new Error(`${card.id} is not marked published: a card without it is saved as a draft`)
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(String(card.updatedAt || ''))) throw new Error(`${card.id} carries no updatedAt instant`)
}
cards.length = 0
cards.push(...PUBLISHED_CARDS)

const cardIds = new Set(cards.map((card) => card.id))
if (cardIds.size !== cards.length) throw new Error('two days produce the same card id')
for (const card of cards) {
  if (!/^https:\/\/[^\s]+$/.test(String(card.source || ''))) throw new Error(`${card.id} has no published source`)
  if (!String(card.body || '').trim()) throw new Error(`${card.id} has no text`)
  if (!String(card.attribution || '').trim()) throw new Error(`${card.id} does not name its source on the card`)
}

writeFileSync(
  path.join(root, 'src/data/calendarBank2027.json'),
  JSON.stringify(
    {
      year: 2027,
      startsOn: START,
      endsOn: END,
      note:
        'One row per day, from the day the bank was built through the end of 2027. Every row points at something already ' +
        'verified: a verse with its own text and its page, or a hadith by number from src/data/hadithSources.json. No ' +
        'card is used twice. Hijri occasions are kept in a separate override table from the official statement, never ' +
        'computed here.',
      days,
    },
    null,
    2,
  ) + '\n',
)

console.log(`bank: ${days.length} days, ${usedVerses} verses, ${usedHadith} hadiths, ${new Set(refs).size} different cards`)
console.log(`first: ${days[0].date} ${days[0].kind} ${days[0].ref}`)
console.log(`last:  ${days[days.length - 1].date} ${days[days.length - 1].kind} ${days[days.length - 1].ref}`)
console.log(`cards module: ${cards.length} cards, ${cardIds.size} different ids`)

const modulePath = path.join(root, 'src/data/dailyCardBank.js')
const body = cards
  .map((card) => '  ' + JSON.stringify(card))
  .join(',\n')
writeFileSync(
  modulePath,
  `// Generated by scripts/build-daily-card-bank.mjs — do not edit by hand. Run \`node scripts/build-daily-card-bank.mjs\`.\n` +
    `//\n` +
    `// The card bank the app rotates through: one card per day, ${cards.length} cards, no card\n` +
    `// twice. Every card carries its own text, its published source and the date that source was read. A verse links to\n` +
    `// its page on quran.com; a hadith names the collection and the number on the card and links to sunnah.com.\n` +
    `export const DAILY_CARD_BANK_START = '${START}'\n` +
    `export const DAILY_CARD_BANK = Object.freeze([\n${body},\n])\n`,
)
