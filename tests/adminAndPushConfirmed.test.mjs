// Three more screens that said «اتحفظ» / «تم» on a write that was only queued on the phone.
//
// firebase.js opens Firestore with persistentLocalCache, so setDoc and addDoc resolve locally. The
// dashboard switch claimed the flag was saved in the server settings, the radar screen claimed a
// change was staged, and the notification screen claimed the device was linked to push — the last one
// silently, because a device with no token on the server never receives anything.
//
// The rule these tests hold: the server's own copy is read before the sentence is said, and the
// sentence for a failed read is a failure.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Loaded inside the tests that need it, so the source checks below still run (and fail) on a tree
// that does not have the helper yet.
const load = () => import('../src/utils/confirmedWrite.js')

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const fakeFs = ({ data = null, exists = true, throws = false } = {}) => ({
  getDocFromServer: async () => {
    if (throws) throw new Error('unavailable')
    return { exists: () => exists, data: () => data }
  },
})

test('the server copy is read as data, so a screen can check the value it wrote', async () => {
  assert.deepEqual(await (await load()).readDocumentNow({ path: 'settings/automationJobs' }, fakeFs({ data: { jobs: { daily: { enabled: true } } } })), { jobs: { daily: { enabled: true } } })
})

test('a document the server does not have, or could not be read, is null and not a pass', async () => {
  assert.equal(await (await load()).readDocumentNow({ path: 'x' }, fakeFs({ exists: false })), null)
  assert.equal(await (await load()).readDocumentNow({ path: 'x' }, fakeFs({ throws: true })), null)
})

test('the automation switch waits for the flag on the server before it says it was saved', () => {
  const screen = read('../src/AdminAutomation.jsx')
  const readAt = screen.indexOf('await readDocumentNow(jobsRef)')
  const saidAt = screen.indexOf('اتحفظ «')
  assert.ok(readAt > 0, 'the switch has to read the settings document back')
  assert.ok(readAt < saidAt, 'and only then say «اتحفظ في إعدادات الخادم»')
  assert.ok(screen.includes('onServer?.jobs?.[id]?.enabled!==next[id].enabled'), 'the value compared is the flag it wrote')
  // 18 Dec: the revert sentence was rewritten to «التغيير ما اتحفظش، فرجعنا للحالة الأخيرة المعروفة»; the guarantee
  // is the same one: a read that does not show the flag puts the card back and says so.
  assert.ok(screen.includes('التغيير ما اتحفظش'), 'and a failed read reverts the card with a sentence')
})

test('the radar screen stages a change only once the server has the record', () => {
  const screen = read('../src/AdminRadar.jsx')
  const writeAt = screen.indexOf("await addConfirmed({ db, path: 'radarChanges'")
  const saidAt = screen.indexOf('تم حفظ التغيير في مرحلة')
  assert.ok(writeAt > 0, 'the change goes through the confirmed write')
  assert.ok(writeAt < saidAt, 'and the sentence comes after it')
  assert.equal(screen.includes("await addDoc(collection(db, 'radarChanges')"), false)
  assert.ok(screen.includes('التغيير ما اتحفظش'), 'the review wrapper still has its failure sentence')
})

test('the device is only called linked to push when the server holds its token', () => {
  const source = read('../src/firebase.js')
  const readAt = source.indexOf('await readDocumentNow(tokenRef)')
  const saidAt = source.indexOf("state:'fcm'")
  assert.ok(readAt > 0, 'the token document is read back from the server')
  assert.ok(readAt < saidAt, 'before «تم تفعيل الإشعارات وربط جهازك»')
  assert.ok(source.includes("linked?.token!==token"), 'the token on the server is what decides')
  assert.ok(source.includes("state:'not-linked'"), 'and there is a failure state of its own, not a silent pass')
})
