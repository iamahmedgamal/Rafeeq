import test from 'node:test'
import assert from 'node:assert/strict'
import { cardsStudio, CARD_TEMPLATE_LIMIT } from '../src/utils/cardsStudio.js'

// سقف البطاقات: المستند لازم يستوعب بطاقة يومية جديدة كل يوم لشهور، والحد الحقيقي هو حجم مستند فايرستور.
const card = index => ({
  id: `daily-${index}`,
  title: `بطاقة ${index}`,
  body: `نص البطاقة رقم ${index} اللي بيتكتب على الصورة.`,
  attribution: `مصدر ${index}`,
  source: 'https://rafeeq-eg.pages.dev/',
  kind: 'information',
  palette: 'nile',
  published: true
})
const deck = count => ({ schemaVersion: 1, templates: Array.from({ length: count }, (_, i) => card(i + 1)) })

test('the studio keeps a sixty-card document', () => {
  const value = cardsStudio(deck(60))
  assert.ok(value, 'a 60-card document must not be refused')
  assert.equal(value.templates.length, 60)
})

test('the studio refuses one card past the raised ceiling', () => {
  assert.ok(cardsStudio(deck(CARD_TEMPLATE_LIMIT)))
  assert.equal(cardsStudio(deck(CARD_TEMPLATE_LIMIT + 1)), null)
})

test('a full document stays well under the one megabyte Firestore limit', () => {
  const value = cardsStudio(deck(CARD_TEMPLATE_LIMIT))
  const bytes = Buffer.byteLength(JSON.stringify(value), 'utf8')
  assert.ok(bytes < 900_000, `a ${CARD_TEMPLATE_LIMIT}-card document is ${bytes} bytes`)
})
