// The daily cards are the document the native reader already reads off the pack channel, and until now the channel had
// no class for them: `settings/cardTemplates` was read from Firestore on the device and nothing ever packed it.
//
// What this pins: the class is listed everywhere a class has to be listed (the manifest, the server's document list,
// the reader's accepted kinds), the reader validates a packed document with the same normalizer the publication path
// uses, a packed class is asked for on every open instead of waiting out the six-hour window, and a published card
// document actually renders into a pack - so a card edit reaches a device in minutes.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PACK_CLASSES } from '../src/utils/packManifest.js'
import { PACK_DOCUMENT_KINDS, storedCopyIsEnough } from '../src/utils/packDocuments.js'
import { PACK_DOCUMENTS, renderPacks } from '../server/_packs.js'
import { publicCardsStudio, STARTER_CARDS } from '../src/utils/cardsStudio.js'

const good = () => ({ schemaVersion: 1, templates: STARTER_CARDS.slice(0, 2).map(card => ({ ...card })) })

test('cardTemplates is a pack class in the manifest, the server and the reader', () => {
  assert.ok(PACK_CLASSES.includes('cardTemplates'), 'the manifest knows the class')
  assert.ok(PACK_DOCUMENTS.includes('cardTemplates'), 'the publish path reads the document')
  assert.ok(PACK_DOCUMENT_KINDS.includes('cardTemplates'), 'a device accepts the pack')
})

test('the reader validator is the publication normalizer, so junk cannot land on a device', () => {
  assert.ok(publicCardsStudio(good()), 'a valid card document normalizes')
  const junk = [
    {},
    { schemaVersion: 1 },
    { schemaVersion: 1, templates: [{}] },
    { schemaVersion: 1, templates: [{ ...STARTER_CARDS[0], id: 'BAD ID' }] },
    { schemaVersion: 1, templates: [STARTER_CARDS[0], STARTER_CARDS[0]] },
    // 29 Dec 2026: the deck-id refusal was dropped by owner decision («شرط «id مش من ids المحمّل» بيتشال خالص من الاتنين»),
    // so junk here is a colour the app cannot draw.
    { schemaVersion: 1, templates: [{ ...STARTER_CARDS[0], palette: 'gold' }] }
  ]
  for (const value of junk) assert.equal(publicCardsStudio(value), null, `refused: ${JSON.stringify(value).slice(0, 80)}`)
  const source = readFileSync(new URL('../src/utils/packDocuments.js', import.meta.url), 'utf8')
  assert.ok(/kind === 'cardTemplates'[\s\S]{0,200}publicCardsStudio/.test(source), 'the pack validator is that normalizer')
})

test('a packed card document is asked for on every open, not held for the six-hour window', () => {
  assert.equal(storedCopyIsEnough('cardTemplates', true), false, 'a packed document asks the manifest inside the window')
  assert.equal(storedCopyIsEnough('siteContent', true), true, 'a document no pack carries keeps its stored copy')
})

test('a published card document renders into a pack with its own version', () => {
  const { manifest, writes } = renderPacks({ documents: { cardTemplates: good() }, now: () => '2026-12-17T00:00:00.000Z' })
  assert.ok(manifest.packs.cardTemplates, 'the manifest carries the class')
  const write = writes.find(entry => String(entry.path || '').includes('cardTemplates'))
  assert.ok(write, 'the pack document is written')
  const body = JSON.parse(write.data.body)
  assert.equal(body.class, 'cardTemplates')
  assert.equal(body.document.templates.length, 2, 'the cards travel in the pack')
})
