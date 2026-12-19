// A document needs to say when it was written, or two phones that both edited it can never be ordered
// and the conflict is counted forever. This patch puts a time on the sealed row at save time, carries
// it up to the cloud, and lets the merge use it: only a strictly later document may replace this one.
//
// A document with no time of its own is not given one. The moment of upload is not the moment the
// document was written, and stamping it there is what let an old copy beat a real edit.
//
// Two rules stay exactly as they were. Without a time on both sides, the copy in the hand wins. And an
// equal time is not "newer", so it never overwrites anything.
import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { vaultTransaction, VAULT_DOCUMENTS as DOCS } from '../src/utils/vaultStorage.js'
import { mergeCloudIntoVault, planCloudDoc, setCloudEnabled } from '../src/utils/vaultCloud.js'

const A = 'uid-a'
const EARLIER = '2026-12-04T09:00:00.000Z'
const LATER = '2026-12-05T09:00:00.000Z'
const sealed = (id, ct, updatedAt) => ({ id, createdAt: 1_700_000_000_000, enc: { iv: 'aXY=', ct }, ...(updatedAt ? { updatedAt } : {}) })

function memoryStorage() {
  const map = new Map()
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), clear: () => map.clear() }
}
function fakeRead({ docs = [] } = {}) {
  return {
    doc: (db, ...parts) => ({ path: parts.join('/') }),
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    getDocs: async () => ({ docs: docs.map(row => ({ id: row.id, data: () => row })) }),
    getDoc: async () => ({ exists: () => false, data: () => null }),
  }
}
const rowsIn = scope => vaultTransaction(DOCS, 'readonly', s => s.getAll(), scope)
const putIn = (scope, row) => vaultTransaction(DOCS, 'readwrite', s => s.put(row), scope)
const clearStore = scope => vaultTransaction(DOCS, 'readwrite', s => s.clear(), scope)
const fresh = async () => { globalThis.localStorage = memoryStorage(); setCloudEnabled(A, true); await clearStore(A) }

test('a document keeps the time it was written, and the upload uses that time rather than the moment of upload', () => {
  const planned = planCloudDoc(sealed('v_1', 'b25l', EARLIER), Date.parse(LATER))
  assert.equal(planned.ok, true)
  assert.equal(planned.doc.updatedAt, EARLIER, 'a document written yesterday does not become new today')
  // 9 December 2026: a document with no time of its own is no longer stamped with the moment of upload.
  // Until this date the line below wrote new Date(now).toISOString(), and that invented stamp outranked a
  // genuinely newer edit made on another phone: a document saved before updatedAt existed, uploaded on 6
  // December, replaced a 5 December edit with the older content. The upload now says nothing about when
  // the document was written, and the merge counts that silence as a conflict instead of a replacement.
  const undated = planCloudDoc(sealed('v_2', 'dHdv'), Date.parse(LATER))
  assert.equal('updatedAt' in undated.doc, false, 'a document with no time of its own is uploaded with no time')
  const tooLong = planCloudDoc({ ...sealed('v_3', 'dGhyZWU='), updatedAt: 'x'.repeat(41) }, Date.parse(LATER))
  assert.equal('updatedAt' in tooLong.doc, false, 'an unusable time is left out, not replaced with the upload time')
})

test('an older copy with no time of its own cannot overwrite a newer edit from another phone', async () => {
  await fresh()
  // Phone B edited v_1 at 09:00 on 5 December and the row carries that real updatedAt.
  await putIn(A, sealed('v_1', 'bmV3ZXI=', LATER))
  // Phone A holds the same document from the build before updatedAt existed, and uploads it on 6 December.
  const upload = planCloudDoc(sealed('v_1', 'b2xkZXI='), Date.parse('2026-12-06T09:00:00.000Z'))
  assert.equal('updatedAt' in upload.doc, false, 'the upload carries no time the document does not have')
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [upload.doc] }) })
  assert.deepEqual({ added: result.added, same: result.same, replaced: result.replaced, conflicts: result.conflicts },
    { added: 0, same: 0, replaced: 0, conflicts: 1 }, 'no time on one side is ambiguous, so it is a conflict')
  assert.equal((await rowsIn(A))[0].enc.ct, 'bmV3ZXI=', 'the newer edit is still the one on the phone')
  assert.equal((await rowsIn(A))[0].updatedAt, LATER, 'and it still carries its own time')
})

test('a document written later on another phone replaces this one', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'bWluZQ==', EARLIER))
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1', 'dGhlaXJz', LATER)] }) })
  assert.deepEqual({ added: result.added, replaced: result.replaced, conflicts: result.conflicts }, { added: 0, replaced: 1, conflicts: 0 })
  const [row] = await rowsIn(A)
  assert.equal(row.enc.ct, 'dGhlaXJz', 'the newer copy is the one on the phone now')
  assert.equal(row.updatedAt, LATER, 'and it carries its own time')
})

test('a document written later on this phone is not replaced by an older cloud copy', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'bWluZQ==', LATER))
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1', 'bWlz', EARLIER)] }) })
  assert.equal(result.replaced, 0)
  assert.equal(result.conflicts, 1)
  assert.equal((await rowsIn(A))[0].enc.ct, 'bWluZQ==', 'the newer local copy stays')
})

test('an equal time is not newer, so nothing is overwritten', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'bWluZQ==', LATER))
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1', 'bWlz', LATER)] }) })
  assert.equal(result.replaced, 0)
  assert.equal(result.conflicts, 1)
  assert.equal((await rowsIn(A))[0].enc.ct, 'bWluZQ==')
})

test('without a time on both sides the copy in the hand still wins', async () => {
  await fresh()
  await putIn(A, sealed('v_1', 'bWluZQ=='))
  const result = await mergeCloudIntoVault({ uid: A, scope: A, api: fakeRead({ docs: [sealed('v_1', 'bWlz', LATER)] }) })
  assert.equal(result.replaced, 0, 'one side has no time, so there is nothing to compare')
  assert.equal(result.conflicts, 1)
  assert.equal((await rowsIn(A))[0].enc.ct, 'bWluZQ==')
})

test('the save writes the time on the sealed row, before it reaches the store', () => {
  const source = readFileSync('src/components/Vault.jsx', 'utf8')
  const save = source.slice(source.indexOf('const saveDocBody'), source.indexOf('const deleteDoc'))
  // The row that is sealed is the one that fits the cloud copy (the pages may have been re-encoded smaller
  // first), and the time goes on that sealed row.
  assert.match(save, /const raw=\{\.\.\.\(fit\.sealed\|\|await sealDoc\(key,saved\)\),updatedAt:new Date\(\)\.toISOString\(\)\}/,
    'the sealed row carries the moment it was saved')
  assert.ok(save.indexOf('updatedAt:new Date().toISOString()') < save.indexOf('await saveManagedDocument'),
    'and it is set before the local write')
  // 19 Dec 2026: the reload after the cloud merge is no longer gated on `added||replaced`. A pull that
  // found the row already written, by another pull that was still running, left the screen on the list it
  // had loaded before that row existed: the "document never came back to the list" failure. A replaced
  // document still refreshes the list, and so does one that was already there.
  assert.match(source, /await reloadDocsWhenFree\(k\)\}/, 'the list is rebuilt after the merge, added or not')
  assert.ok(!/if\(r\.added\|\|r\.replaced\)void reloadDocsWhenFree\(k\)/.test(source), 'the reload is not gated on this merge having written something')
})
