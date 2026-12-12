// The Cairo bus fare table is the first document to ride the pack channel besides the two the owner edits by hand.
//
// What this pins: the class is listed everywhere a class has to be listed (the manifest, the server's document list,
// the reader's accepted kinds), the validator refuses anything the publication path would also refuse, and a published
// document actually renders into a pack - so a fare edit reaches a device in minutes instead of on the six-hour read.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PACK_CLASSES } from '../src/utils/packManifest.js'
import { PACK_DOCUMENT_KINDS } from '../src/utils/packDocuments.js'
import { PACK_DOCUMENTS, renderPacks } from '../server/_packs.js'
import { normalizeTransitFares } from '../src/utils/transitFarePublication.js'

const good = () => ({
  schemaVersion: 1,
  table: 'cairoBusTariff',
  rows: [{ key: 'خط 900 - عادي', fare: '5', source: 'https://example.gov.eg/a', checkedAt: '2026-12-01' }]
})

test('cairoBusTariff is a pack class in the manifest, the server and the reader', () => {
  assert.ok(PACK_CLASSES.includes('cairoBusTariff'), 'the manifest knows the class')
  assert.ok(PACK_DOCUMENTS.includes('cairoBusTariff'), 'the publish path reads the document')
  assert.ok(PACK_DOCUMENT_KINDS.includes('cairoBusTariff'), 'a device accepts the pack')
})

test('the reader validator is the publication normalizer, so junk cannot land on a device', () => {
  assert.ok(normalizeTransitFares(good()), 'a valid table normalizes')
  for (const junk of [null, {}, { table: 'cairoBusTariff' }, { table: 'nope', rows: [{}] }, { table: 'cairoBusTariff', rows: [] }]) {
    assert.equal(normalizeTransitFares(junk), null, `refused: ${JSON.stringify(junk)}`)
  }
  const source = readFileSync(new URL('../src/utils/packDocuments.js', import.meta.url), 'utf8')
  assert.ok(/kind === 'cairoBusTariff'[\s\S]{0,200}normalizeTransitFares/.test(source), 'the pack validator is that normalizer')
})

test('a published fare document renders into a pack with its own version', () => {
  const { manifest, writes } = renderPacks({ documents: { cairoBusTariff: good() }, now: () => '2026-12-12T00:00:00.000Z' })
  assert.ok(manifest.packs.cairoBusTariff, 'the manifest carries the class')
  assert.ok(writes.some(write => String(write.path || '').includes('cairoBusTariff')), 'the pack document is written')
})
