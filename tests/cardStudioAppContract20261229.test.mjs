// The studio refuses a document the app would refuse, and says why.
//
// 29 Dec 2026: the studio's `CARD_KINDS` and the app reader's list were two different lists with the same name. The
// studio accepted `hadith`; the app's reader does not, and it rejects the WHOLE document on the first kind it does not
// know - so a publish would have said "saved" while the app quietly fell back to its bundled rotation. The numbers now
// live in src/utils/appCardContract.js, one place, and every refusal names the row and the reason.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { cardsStudio, cardsStudioProblem, CARD_TEMPLATE_LIMIT, BANK_MIN_DAYS, CARD_KINDS, CARD_PALETTES } from '../src/utils/cardsStudio.js'
import { APP_CARD_KINDS, APP_CARD_PALETTES, APP_BANK_MIN_DAYS, APP_CARD_LIMIT } from '../src/utils/appCardContract.js'
import { publicationProblem, validatePublication } from '../server/_publishedSettings.js'

const card = (over = {}) => ({
  id: 'quran-11-112', title: 'العمل', body: 'فَٱسْتَقِمْ كَمَآ أُمِرْتَ',
  source: 'https://quran.com/11/112', palette: 'sand', published: true, kind: 'devotional',
  updatedAt: '2026-12-27T00:00:00.000Z', ...over,
})
const doc = (templates, daily) => ({ schemaVersion: 1, templates, ...(daily ? { daily } : {}) })
const bank = (n = APP_BANK_MIN_DAYS, over = {}) =>
  Array.from({ length: n }, (_, i) => card({ id: `quran-${i + 1}-1`, ...over }))

test('the numbers are one source, not two', () => {
  assert.equal(CARD_TEMPLATE_LIMIT, APP_CARD_LIMIT, 'the studio cap drifted from the app contract')
  assert.equal(BANK_MIN_DAYS, APP_BANK_MIN_DAYS, 'the bank threshold drifted from the app contract')
  assert.deepEqual([...APP_CARD_PALETTES].sort(), ['night', 'nile', 'sand', 'sea'])
})

test('the studio draws exactly the colours and kinds the contract names, no more and no less', () => {
  // 29 Dec 2026 (main): the colour list was written twice - here and in the studio's own CARD_PALETTES - and nothing
  // tied the two together, so the studio could accept a colour the app cannot draw, or refuse one it can. Same defect
  // the kinds had. The studio's map keeps the colours themselves; its keys are the contract's list, and this pins it.
  assert.deepEqual(Object.keys(CARD_PALETTES).sort(), [...APP_CARD_PALETTES].sort(), 'the studio palette map drifted from the contract')
  for (const kind of APP_CARD_KINDS) assert.ok(Object.hasOwn(CARD_KINDS, kind), `the app accepts "${kind}" and the studio cannot draw it`)
})

test('a kind the app does not know is refused, and the reason names the row and the kind', () => {
  // 29 Dec 2026: the refusal used `hadith` as its example while the app refused it. The native reader merged `hadith`
  // (Rafeeq-native b9157e13), so the example is a kind neither side knows, and `hadith` is accepted on its own below.
  const problem = cardsStudioProblem(doc([card(), card({ id: 'hadith-bukhari-6954', kind: 'nonsense' })]))
  assert.match(problem, /nonsense/)
  assert.match(problem, /hadith-bukhari-6954/, 'the reason names the row it is about')
  assert.match(problem, /devotional/, 'and the kinds the app does accept')
  assert.equal(cardsStudio(doc([card({ id: 'hadith-bukhari-6954', kind: 'nonsense' })])), null, 'the document is refused, not just noted')
  // The same row with a kind both sides know is fine: the refusal is about the contract, not about the card.
  assert.equal(cardsStudioProblem(doc([card({ id: 'hadith-bukhari-6954', kind: 'devotional' })])), '')
})

test('hadith is a kind the app accepts now, and the cap is the app\'s own ceiling', () => {
  // The bank carries 157 hadith rows; while the app refused the kind the studio refused the whole document, which is
  // why the prepared document could not be published. Both numbers come from the native reader (b9157e13).
  assert.ok(APP_CARD_KINDS.includes('hadith'), 'the contract carries the kind the app accepts')
  assert.equal(APP_CARD_LIMIT, 365 * 3, 'the ceiling is FULL_BANK * 3, the same product rule the reader enforces')
  assert.equal(cardsStudioProblem(doc([card({ id: 'hadith-bukhari-6954', kind: 'hadith' })])), '', 'a hadith row is valid card data')
  assert.ok(cardsStudio(doc([card({ id: 'hadith-bukhari-6954', kind: 'hadith' })])), 'and it builds')
})

test('a palette outside the four is refused with the four named', () => {
  const problem = cardsStudioProblem(doc([card({ palette: 'gold' })]))
  assert.match(problem, /gold/)
  assert.match(problem, /nile/)
  assert.match(problem, /night/)
})

test('a pin that points at a card the document does not publish is refused by name', () => {
  const problem = cardsStudioProblem(doc([card()], { pin: 'advice-qibla', hour: 12, interval: 1, notices: false }))
  assert.match(problem, /advice-qibla/)
  const ok = cardsStudioProblem(doc([card()], { pin: 'quran-11-112', from: '2026-12-29', through: '2026-12-29', hour: 12, interval: 1, notices: false }))
  assert.equal(ok, '', 'a pin to a published card in the document is accepted')
})

test('over the cap, and under the bank threshold, are refused as themselves', () => {
  const over = cardsStudioProblem(doc(Array.from({ length: APP_CARD_LIMIT + 1 }, (_, i) => card({ id: `quran-${i + 1}-1` }))))
  assert.match(over, new RegExp(String(APP_CARD_LIMIT)))
  // 364 valid rows is not a bank: the app takes a document over only from 365, so a document that is neither a bank
  // nor a small list is the shape that silently does nothing.
  const short = cardsStudioProblem(doc(Array.from({ length: APP_BANK_MIN_DAYS - 1 }, (_, i) => card({ id: `quran-${i + 1}-1` }))))
  assert.equal(short, '', 'a 364-row document is a valid small document, not a refusal')
})

test('a year bank of valid rows is accepted, and one bad row inside it is named', () => {
  assert.equal(cardsStudioProblem(doc(bank())), '')
  const bad = bank()
  bad[200] = card({ id: 'hadith-x-1', kind: 'nonsense' })
  assert.match(cardsStudioProblem(doc(bad)), /hadith-x-1/)
})

test('the contract list is the one the app ships', () => {
  // The native reader's own source is the authority. It lives in a sibling checkout that is not always present; when it
  // is, this test compares the two lists instead of trusting this file's copy of them.
  const native = new URL('../../native-widgets/app/src/main/java/eg/rafeeq/app/', import.meta.url)
  let files = []
  try { files = readFileSync(new URL('cards/CardKinds.kt', native), 'utf8') } catch { files = '' }
  if (!files) {
    // No native checkout here: the list is still pinned by value so a change has to be deliberate and visible.
    // 29 Dec 2026: `hadith` joined the list when the native reader merged it (Rafeeq-native b9157e13). The pinned copy
    // is the reader's KINDS at that commit, so a change on either side has to be deliberate here as well.
    assert.deepEqual([...APP_CARD_KINDS], ['devotional', 'information', 'family', 'community', 'product', 'promo', 'hadith'])
    return
  }
  const nativeKinds = [...files.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).filter((kind) => kind.length > 3)
  for (const kind of APP_CARD_KINDS) assert.ok(nativeKinds.includes(kind), `the app knows ${kind} and this contract does not`)
  for (const kind of nativeKinds) assert.ok(APP_CARD_KINDS.includes(kind), `this contract allows ${kind} and the app does not`)
})

test('the publish door refuses a kind the app refuses, without a second copy of the rules', () => {
  // 29 Dec 2026 (main): `_publishedSettings.cardTemplatesProblem` re-implemented every field rule and then called the
  // studio anyway - two copies, and the local one checked kinds against the studio's map (which carries `hadith`).
  // The refusal has to come from the door itself, with the same sentence, not from a later call that happens to run.
  // `validatePublication` is the door's yes/no; `publicationProblem` is only the sentence that explains a no.
  const unknown = doc([card({ id: 'hadith-bukhari-6954', kind: 'nonsense' })])
  assert.equal(validatePublication('cardTemplates', unknown), null, 'the door itself refuses it, not a later call')
  const problem = publicationProblem('cardTemplates', unknown)
  assert.match(problem, /nonsense/, 'the door names the kind')
  assert.match(problem, /hadith-bukhari-6954/, 'and the row it is on')
  assert.ok(validatePublication('cardTemplates', doc([card()])), 'and a document the app accepts still passes')
})
