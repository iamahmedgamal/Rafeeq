// appContent وbrandReference ليهم باكدج، بس الهوك كان بيرجع الكاش المحلي على طول لو أقل من 6 ساعات، فتعديل المحتوى من
// الداشبورد كان ممكن يستنى نص يوم. الاختبار ده بيحرس إن القرار بقى «في باكدج؟ اسأل النسخة» مش «الكاش لسه جديد؟».
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { storedCopyIsEnough, PACK_DOCUMENT_KINDS } from '../src/utils/packDocuments.js'

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('a document that has a pack asks which version is current, even inside the one-shot window', () => {
  for (const kind of PACK_DOCUMENT_KINDS) {
    assert.equal(storedCopyIsEnough(kind, true), false, kind + ' must ask the manifest')
    assert.equal(storedCopyIsEnough(kind, false), false, kind + ' must read')
  }
})

test('a document with no pack keeps using the copy on the device for the window', () => {
  assert.equal(storedCopyIsEnough('siteContent', true), true)
  assert.equal(storedCopyIsEnough('productCriteria', true), true)
  assert.equal(storedCopyIsEnough('siteContent', false), false)
  assert.equal(storedCopyIsEnough(undefined, true), true)
})

test('the hook uses that decision instead of returning the stored copy on freshness alone', () => {
  const hook = source('src/utils/publishedConfig.js')
  assert.match(hook, /if\(storedCopyIsEnough\(kind,oneShotFresh\(kind\)\)\)/)
  assert.equal(/if\(oneShotFresh\(kind\)\)\{/.test(hook), false, 'the freshness-only guard is gone')
  assert.match(hook, /import \{ readPackDocument, snapshotOf, storedCopyIsEnough \} from '\.\/packDocuments'/)
})

test('the packed documents are ones the dashboard edits and the app reads', () => {
  const hook = source('src/utils/publishedConfig.js')
  assert.match(hook, /ONE_SHOT_KINDS = Object\.freeze\(\['appContent'/)
  // cairoBusTariff joined on 12 Dec 2026, when the fare table started travelling as a pack instead of waiting on the
  // six-hour read. The guard is unchanged in meaning: every packed document must also be a one-shot read kind, or the
  // pack would be fetched for a document the app never asks for.
  // prayerCard joined on 13 Dec 2026 with the prayer card's background: the owner's choice has to reach a phone in
  // minutes, and the image he uploaded travels inside the document so there is no second request for the picture.
  assert.deepEqual([...PACK_DOCUMENT_KINDS], ['appContent', 'brandReference', 'cairoBusTariff', 'prayerCard'])
  for (const kind of PACK_DOCUMENT_KINDS) assert.ok(hook.includes(`'${kind}'`), `${kind} is a one-shot kind`)
  // the packed read still runs first and the Firestore read is what it skips when a pack answered
  assert.match(hook, /readPackDocument\(kind\)\.then/)
})
