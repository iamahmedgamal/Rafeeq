// Three dashboard screens that said «تم» on a write that was only queued, or on a send nobody read the
// answer to.
//
// firebase.js opens Firestore with persistentLocalCache, so updateDoc, deleteDoc and batch.commit all
// resolve once the write is queued on the machine running the dashboard. And adminApi always resolves,
// with {ok:false,error} when the notification service refused, so a refused thank-you used to print
// «اتبعت الشكر».
//
// The rule these tests hold: the server's own copy decides, and the sentence for a failed read or a
// refused send is a failure. The source checks are ordered, so a screen that says the words first and
// reads afterwards fails here.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { thanksOutcome } from '../src/admin/barcodeThanks.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('a refused notification batch is not a thank-you, and keeps the watchers', () => {
  const refused = thanksOutcome([{ ok: true, sent: 3 }, { ok: false, error: 'خطأ 500' }])
  assert.equal(refused.ok, false)
  assert.equal(refused.error, 'خطأ 500')
  assert.equal(refused.sent, 3, 'only what the service accepted is counted')
  assert.equal(thanksOutcome([{ ok: false, error: 'تعذر الاتصال بالخادم' }]).ok, false)
})

test('an accepted batch with nothing sent is still not a thank-you', () => {
  const empty = thanksOutcome([{ ok: true, sent: 0 }, { ok: true }])
  assert.equal(empty.ok, false)
  assert.match(empty.error, /ما أكدتش/)
})

test('a thank-you is only said for the sends the service accepted', () => {
  const all = thanksOutcome([{ ok: true, sent: 4 }, { ok: true, sent: 2 }])
  assert.deepEqual(all, { ok: true, sent: 6, error: '' })
  const screen = read('../src/admin/BarcodeMissesPanel.jsx')
  const checkAt = screen.indexOf('if (!outcome.ok) throw new Error(outcome.error)')
  const saidAt = screen.indexOf('اتبعت الشكر لـ')
  assert.ok(checkAt > 0, 'the screen reads the answer it got')
  assert.ok(checkAt < saidAt, 'and only then says the thank-you was sent')
  assert.equal(screen.includes('${uids.length} مستخدم.`'), false, 'the count is not the number of people it tried to reach')
  assert.ok(screen.includes('${outcome.sent} طلب إرسال'), 'it says what the service accepted, not what was asked')
})

test('a cleared barcode miss leaves the list only once the server no longer has it', () => {
  const screen = read('../src/admin/BarcodeMissesPanel.jsx')
  const deleteAt = screen.indexOf('await deleteDoc(ref)')
  const confirmAt = screen.indexOf('if (await readDocumentNow(ref)) throw new Error')
  const rowAt = screen.indexOf("setRows(r => r.filter(x => x.id !== row.id))")
  assert.ok(deleteAt > 0 && confirmAt > deleteAt, 'the delete is read back from the server')
  assert.ok(confirmAt < rowAt, 'and the row is dropped after that, not before')
})

test('a stop suggestion decision is only reported once the server holds the status it wrote', () => {
  const screen = read('../src/AdminTransit.jsx')
  const writeAt = screen.indexOf("await updateDoc(doc(db, 'transitStops', row.id), { status, reviewedAt: serverTimestamp() })")
  const readAt = screen.indexOf("await readDocumentNow(doc(db, 'transitStops', row.id))")
  const saidAt = screen.indexOf('اتقفل اقتراح الموقف بعد المراجعة')
  assert.ok(writeAt > 0 && readAt > writeAt, 'the stop is read back after the write')
  assert.ok(readAt < saidAt, 'and the sentence comes after the read')
  assert.ok(screen.includes("savedStop?.status !== status"), 'the status on the server is what decides')
  assert.ok(screen.includes('قرار اقتراح الموقف ما اتأكدش على السيرفر'), 'a failed read has its own sentence')
})

test('a saved announcement waits for the message document on the server', () => {
  const screen = read('../src/AdminAudience.jsx')
  const commitAt = screen.indexOf('await batch.commit()')
  const readAt = screen.indexOf("await readDocumentNow(doc(db,'messages',plan.id))")
  const savedAt = screen.indexOf('inboxSaved=true')
  const saidAt = screen.indexOf('تم حفظ الرسالة داخل التطبيق.')
  assert.ok(commitAt > 0 && readAt > commitAt, 'the message is read back after the batch commits')
  assert.ok(readAt < savedAt, 'and the screen does not count it saved before that read')
  assert.ok(savedAt < saidAt, 'so the sentence can only follow a confirmed message')
  assert.ok(screen.includes('تعذر تأكيد حفظ الرسالة'), 'a failed read lands in the existing failure sentence')
})

test('a dose logged for the family waits for the server to hold the entry', () => {
  const screen = read('../src/components/FamilyHousehold.jsx')
  const writeAt = screen.indexOf("await addDoc(collection(db, 'families', familyId, 'medLogs')")
  const readAt = screen.indexOf("await readDocumentNow(doc(db, 'families', familyId, 'medLogs', saved.id))")
  const saidAt = screen.indexOf('تم حفظ تسجيل جرعة')
  assert.ok(writeAt > 0 && readAt > writeAt, 'the dose is read back from the server')
  assert.ok(readAt < saidAt, 'and the sentence comes after that read')
  assert.ok(screen.includes('تعذر تأكيد حفظ الجرعة'), 'a failed read keeps its own sentence')
})
