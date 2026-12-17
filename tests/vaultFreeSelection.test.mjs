// A reinstall leaves no stored "active document" choice, because the choice lives on the device only. With
// documents present and no choice, the free tier used to resolve to no active document at all: every
// document rendered locked on the screen that is supposed to show the person their documents are back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ENTITLEMENT_DEFAULTS, selectionWithinLimit } from '../src/utils/entitlements.js'

const screen = readFileSync('src/components/Vault.jsx', 'utf8')
// English vault copy lives in the dictionary since 17 Dec 2026 (vaultI18n.js).
const dict = readFileSync('src/utils/vaultI18n.js', 'utf8')
const free = ENTITLEMENT_DEFAULTS.freeDocuments

test('an empty choice on a fresh install does not lock every document', () => {
  const docs = [{ id: 'newest' }, { id: 'middle' }, { id: 'oldest' }]
  assert.deepEqual(selectionWithinLimit(docs, [], free), [], 'the empty choice resolves to nothing active')
  assert.match(screen, /const chosenFree=selectionWithinLimit\(docs,freeDocs,policy\.freeDocuments\)/)
  assert.match(screen, /const activeFree=chosenFree\.length\|\|!docs\.length\?chosenFree:docs\.slice\(0,policy\.freeDocuments\)\.map\(d=>d\.id\)/,
    'the screen does not fall back to the newest documents when nothing is chosen')
})

test('a locked document says the export still works, so the lock is not a surprise', () => {
  assert.match(screen, /التصدير متاح لكل المستندات، بس العرض والتعديل جوه التطبيق محتاج رفيق Pro/,
    'the locked document does not say that export is still open')
  assert.match(dict, /Export works on every document\. Viewing and editing inside the app needs Rafeeq Pro\./)
})

test('a stored choice still wins over the fallback', () => {
  const docs = [{ id: 'newest' }, { id: 'older' }]
  assert.deepEqual(selectionWithinLimit(docs, ['older'], free), ['older'])
  assert.match(screen, /chosenFree\.length\|\|/, 'the fallback is taken even when a choice exists')
})
