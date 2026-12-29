// 29 Dec 2026: the app installs seven packs and the site publishes six, and nobody could see the difference.
//
// `DataPacks.kt DOCUMENT_PACK_IDS` names officesData and productVerdicts; the live manifest carries neither. Two separate
// causes: productVerdicts was published but never a PACK_CLASS, so handlePack answered 400 to a name the app installs;
// officesData has no web-side source at all. A name in one list and not the other is a pack that never arrives, and it
// looks exactly like a pack that arrived.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_CLASSES, APP_DOCUMENT_PACKS } from '../src/utils/packManifest.js'
import { PACK_DOCUMENTS, PACK_COLLECTIONS } from '../server/_packs.js'

test('every pack the app installs is one this side can serve', () => {
  const served = APP_DOCUMENT_PACKS.filter(pack => pack.published)
  assert.ok(served.length >= 6, 'the published half of the app list is not empty')
  for (const pack of served) {
    assert.ok(PACK_CLASSES.includes(pack.id), `${pack.id}: the app asks for it, so it must be a class the server serves`)
    // A pack travels either as a published settings document or as a collection of rows; `services` is the second kind.
    assert.ok(PACK_DOCUMENTS.includes(pack.id) || PACK_COLLECTIONS.includes(pack.id),
      `${pack.id}: the app installs it, so the publisher must have a source for it`)
  }
})

test('a pack the app installs and this side cannot serve says why, by name', () => {
  const gaps = APP_DOCUMENT_PACKS.filter(pack => !pack.published)
  for (const gap of gaps) {
    assert.ok(typeof gap.reason === 'string' && gap.reason.trim().length > 20, `${gap.id}: a gap without a reason is a gap nobody fixes`)
    assert.ok(!PACK_CLASSES.includes(gap.id) || !(PACK_DOCUMENTS.includes(gap.id) || PACK_COLLECTIONS.includes(gap.id)),
      `${gap.id} is marked as a gap but is published; the list is stale`)
  }
})

test('productVerdicts can be fetched, not only published', () => {
  // The server's publish list had it from 21 Dec; the class list did not, so every fetch was a 400.
  assert.ok(PACK_DOCUMENTS.includes('productVerdicts'))
  assert.ok(PACK_CLASSES.includes('productVerdicts'))
})

test('brandReference is published and read by the site, and the app does not install it', () => {
  // Recorded, not fixed here: the fix is a native patch (add it to DOCUMENT_PACK_IDS), and this side must not quietly
  // drop a pack the site still reads. If either half changes, this test says so.
  assert.ok(PACK_CLASSES.includes('brandReference'))
  assert.ok(PACK_DOCUMENTS.includes('brandReference'))
  assert.ok(!APP_DOCUMENT_PACKS.some(pack => pack.id === 'brandReference'), 'the app list is DataPacks.kt, and brandReference is not in it')
})
