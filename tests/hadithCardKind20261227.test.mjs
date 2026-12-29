// 27 Dec 2026: hadith cards. main's decision: a hadith card carries the saying and its source under the text,
// «(صحيح البخاري، 6011)», exactly where a verse carries «(سورة البقرة، آية 152)» — and its text is the collection's
// own words, never a paraphrase. This file locks the card-side rules; the text/source diff lives with the bank.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CARD_KINDS, CARD_PALETTES, STARTER_CARDS, cardsStudio, cardsStudioProblem, studioCardCopy } from '../src/utils/cardsStudio.js'
import { cardSourceSize, studioCardKind } from '../src/utils/studioCardImage.js'

const card = {
  id: 'hadith-bukhari-13',
  title: 'تحب لأخيك',
  body: 'لا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
  attribution: '(صحيح البخاري، 13)',
  source: 'https://sunnah.com/bukhari:13',
  kind: 'hadith',
  palette: 'nile',
  published: true,
}

test('a hadith is its own card kind, so the renderer can set it in the brand font and still frame it as scripture', () => {
  assert.deepEqual(CARD_KINDS.hadith, ['حديث', 'Hadith'])
  assert.equal(studioCardKind(card), 'hadith')
  assert.equal(studioCardKind({ ...card, kind: '' }), 'information', 'an unlabelled card is not silently a hadith')
})

test('a hadith card is the saying and its source: no title above it, like a verse', () => {
  assert.equal(studioCardCopy(card).title, '')
  assert.equal(studioCardCopy(card).body, card.body)
  assert.equal(studioCardCopy({ ...card, kind: 'information' }).title, 'تحب لأخيك', 'other kinds keep their title')
})

test('the source line under a hadith is the collection and its number, never a bare number', () => {
  assert.match(card.attribution, /^\(صحيح البخاري، \d+\)$/)
  assert.equal(cardSourceSize(68, true), 41, 'at least 60% of the body size')
  assert.ok(cardSourceSize(68, true) >= Math.round(68 * 0.6))
  assert.ok(cardSourceSize(30, true) >= 36, 'never below 36px on a 1080px card')
})

test('a hadith card keeps its source line, and the studio refuses it until the app can draw it', () => {
  // 29 Dec 2026 (main): «الاستوديو لازم يرفض المستند قبل النشر لو التطبيق هيرفضه - ويقول السبب». The app's reader does
  // not know `hadith` yet and rejects the WHOLE document when it meets it, so the studio refuses it here instead of
  // letting a publish that silently changes nothing. What this test still holds: the row keeps its source line and its
  // attribution - the refusal is about the kind, not about the card's credit.
  const refused = cardsStudio({ schemaVersion: 1, templates: [{ ...card, palette: Object.keys(CARD_PALETTES)[0] }] })
  assert.equal(refused, null, 'a hadith card is not publishable while the app cannot draw it')
  const problem = cardsStudioProblem({ schemaVersion: 1, templates: [{ ...card, palette: Object.keys(CARD_PALETTES)[0] }] })
  assert.match(problem, /hadith/)
  assert.match(problem, /devotional/, 'the refusal names the kinds the app does accept')
  // The same row with a kind the app accepts goes through with its credit intact, so the builder is not what refused it.
  const accepted = cardsStudio({ schemaVersion: 1, templates: [{ ...card, kind: 'devotional', palette: Object.keys(CARD_PALETTES)[0] }] })
  assert.ok(accepted, 'the same row is publishable once its kind is one the app knows')
  assert.equal(accepted.templates[0].attribution, '(صحيح البخاري، 13)')
  assert.equal(accepted.templates[0].source, 'https://sunnah.com/bukhari:13')
  assert.ok(!STARTER_CARDS.some(row => row.kind === 'hadith'), 'no hadith ships before Ahmed has seen three of them')
})
