import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { removalLine, restoreLine, restoreLocalFromAccount } from '../src/utils/userRestore.js'
import { SYNC_COLLECTIONS, documentIdFor } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_EVENT } from '../src/utils/userDataSyncRunner.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/
const ARABIC = /[\u0600-\u06FF]/

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    map,
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

function fakeFirestore(remote = {}) {
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => ({ set() {}, async commit() {} }),
    setDoc: async () => {},
  }
  return { api }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const DEAD_EXPENSE = { id: 'expenses_e1', documentId: 'expenses_e1', deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' }

test('one record deleted on another phone is named, and so is the reason', () => {
  assert.equal(removalLine({ expenses: 1 }), 'اتشال من هنا مصروف واحد لأنه اتحذف من جهاز تاني.')
})

test('several of one kind are counted in the user\'s words', () => {
  assert.equal(removalLine({ expenses: 2 }), 'اتشالوا من هنا 2 مصروف لأنهم اتحذفوا من جهاز تاني.')
  assert.equal(removalLine({ meds: 5 }), 'اتشالوا من هنا 5 دوا لأنهم اتحذفوا من جهاز تاني.')
})

test('two kinds go in one line', () => {
  assert.equal(removalLine({ expenses: 2, meds: 1 }), 'اتشالوا من هنا دوا واحد و2 مصروف لأنهم اتحذفوا من جهاز تاني.')
})

test('nothing removed says nothing', () => {
  assert.equal(removalLine({}), null)
  assert.equal(removalLine(null), null)
  assert.equal(removalLine({ expenses: 0 }), null)
  assert.equal(removalLine({ settings: 3 }), null, 'a collection the user does not count has no noun')
})

test('the English UI gets English, not an Arabic sentence in an English app', () => {
  assert.equal(removalLine({ expenses: 1 }, 'en'), 'Removed here: 1 expense. It was deleted on another device.')
  assert.equal(removalLine({ expenses: 2, meds: 1 }, 'en'), 'Removed here: 1 medication, 2 expenses. They were deleted on another device.')
  assert.equal(restoreLine({ expenses: 3 }, 'en'), 'Restored from your account: 3 expenses.')
  assert.ok(!ARABIC.test(removalLine({ expenses: 2, meds: 1 }, 'en')))
  assert.ok(!ARABIC.test(restoreLine({ expenses: 3 }, 'en')))
})

test('every line the sync can show uses Latin digits', () => {
  for (const line of [
    removalLine({ expenses: 1 }), removalLine({ expenses: 2 }), removalLine({ expenses: 12, meds: 3 }),
    restoreLine({ expenses: 3 }), restoreLine({ meds: 1, khatma: 10 }),
    removalLine({ expenses: 12 }, 'en'), restoreLine({ expenses: 3 }, 'en'),
  ]) {
    assert.ok(line && !ARABIC_DIGITS.test(line), 'Arabic-Indic digits are banned everywhere but the Quran: ' + line)
  }
})

test('a restore that only deletes reports the delete and not a restore', () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([{ id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }]),
  })
  const result = restoreLocalFromAccount({ remoteByCollection: { [SYNC_COLLECTIONS.expenses]: [DEAD_EXPENSE] }, storage })
  assert.equal(result.line, null, 'nothing came back, so there is no restore line')
  assert.equal(result.removedLine, 'اتشال من هنا مصروف واحد لأنه اتحذف من جهاز تاني.')
  assert.equal(result.removedCount, 1)
})

test('the sync carries the delete line to the screens', async () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([
      { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' },
      { id: 'e2', date: '2026-12-06', amount: 60, category: 'أكل', note: 'غدا' },
    ]),
  })
  const { api } = fakeFirestore({ 'users/uid-ahmed/expenses': [{ id: 'expenses_e1', data: { deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' } }] })
  const events = []
  globalThis.window = { dispatchEvent: (event) => { events.push(event); return true }, addEventListener() {}, removeEventListener() {} }
  try {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(result.removedLine, 'اتشال من هنا مصروف واحد لأنه اتحذف من جهاز تاني.')
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.removedLine, result.removedLine)
    assert.equal(detail.removedCount, 1)
    assert.deepEqual(detail.removed, { expenses: 1 }, 'the notice rebuilds the line in the app language from this map')
  } finally {
    delete globalThis.window
  }
})

test('a screen shows the line, in the app language, and the app mounts that screen', () => {
  const notice = read('../src/components/SyncNotice.jsx')
  assert.ok(notice.includes('SYNC_EVENT'), 'the notice must listen to the sync')
  assert.ok(notice.includes('removalLine(detail.removed') && notice.includes('restoreLine(detail.restored'), 'both lines are shown')
  assert.ok(notice.includes("lang = 'ar'"), 'a screen that prints Arabic takes lang')
  assert.ok(notice.includes('aria-live="polite"'), 'the line is announced, not only drawn')
  const app = read('../src/App.jsx')
  assert.ok(app.includes("import SyncNotice from './components/SyncNotice'"), 'the app must import the notice')
  assert.ok(app.includes('<SyncNotice lang={lang}/>'), 'the notice must be on the screen, with the app language')
})

test('the tombstone path and the line agree on which records went', () => {
  const storage = memoryStorage({ rfq_khatmah_done: JSON.stringify({ '2026-12-01': true, '2026-12-02': true }) })
  const id = documentIdFor(SYNC_COLLECTIONS.khatma, { date: '2026-12-01' })
  const result = restoreLocalFromAccount({ remoteByCollection: { [SYNC_COLLECTIONS.khatma]: [{ id, documentId: id, deleted: true }] }, storage })
  assert.equal(result.removedLine, 'اتشال من هنا يوم ختمة واحد لأنه اتحذف من جهاز تاني.')
  assert.deepEqual(storage.value('rfq_khatmah_done'), { '2026-12-02': true })
})
