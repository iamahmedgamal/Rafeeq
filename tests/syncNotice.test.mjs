import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  removalLine, restoreLine, syncFailedLine, syncUnreachableLine, restoreLocalFromAccount,
} from '../src/utils/userRestore.js'
import { SYNC_COLLECTIONS, documentIdFor } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_EVENT, SYNC_RUN_KEY, SYNC_RETRY_MS } from '../src/utils/userDataSyncRunner.js'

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

function fakeFirestore(remote = {}, { failCommit = null } = {}) {
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => ({
      set() {},
      async commit() {
        if (failCommit) throw failCommit
      },
    }),
    setDoc: async () => {},
  }
  return { api }
}

// A store that throws for its first `failures` reads and behaves normally after, so a retry can be
// told apart from the pass it replaced.
function flakyFirestore(remote = {}, failures = 1) {
  const { api } = fakeFirestore(remote)
  let reads = 0
  return {
    api: {
      ...api,
      getDocs: async (ref) => {
        reads += 1
        if (reads <= failures) throw new Error('offline')
        return api.getDocs(ref)
      },
    },
    reads: () => reads,
  }
}

const withWindow = (run) => {
  const events = []
  globalThis.window = { dispatchEvent: (event) => { events.push(event); return true }, addEventListener() {}, removeEventListener() {} }
  return Promise.resolve()
    .then(() => run(events))
    .finally(() => { delete globalThis.window })
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const DEAD_EXPENSE = { id: 'expenses_e1', documentId: 'expenses_e1', deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' }
const LOCAL_EXPENSE = { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }

test('a removal is counted the way the app counts every noun: 1, 2, 3 to 10, 11 and up', () => {
  assert.equal(removalLine({ family: 1 }), 'اتشال من هنا سجل عيلي واحد لأنه اتحذف من جهاز تاني.')
  assert.equal(removalLine({ expenses: 2 }), 'اتشالوا من هنا مصروفين لأنهم اتحذفوا من جهاز تاني.')
  assert.equal(removalLine({ family: 3 }), 'اتشالوا من هنا 3 سجلات عيلية لأنهم اتحذفوا من جهاز تاني.')
  assert.equal(removalLine({ expenses: 11 }), 'اتشالوا من هنا 11 مصروف لأنهم اتحذفوا من جهاز تاني.')
  assert.equal(removalLine({ meds: 5 }), 'اتشالوا من هنا 5 أدوية لأنهم اتحذفوا من جهاز تاني.')
})

test('two kinds go in one line, each counted on its own', () => {
  assert.equal(removalLine({ family: 3, expenses: 1 }), 'اتشالوا من هنا مصروف واحد و3 سجلات عيلية لأنهم اتحذفوا من جهاز تاني.')
})

test('nothing removed says nothing', () => {
  assert.equal(removalLine({}), null)
  assert.equal(removalLine(null), null)
  assert.equal(removalLine({ expenses: 0 }), null)
  assert.equal(removalLine({ settings: 3 }), null, 'a collection the user does not count has no noun')
})

test('the restore line carries the removal in the same sentence', () => {
  assert.equal(restoreLine({ expenses: 3 }, { family: 1 }), 'رجّعنا بياناتك من حسابك: 3 مصروفات. اتشال من هنا سجل عيلي واحد لأنه اتحذف من جهاز تاني.')
  assert.equal(restoreLine({ expenses: 3 }), 'رجّعنا بياناتك من حسابك: 3 مصروفات.')
  assert.equal(restoreLine({}, { family: 1 }), 'اتشال من هنا سجل عيلي واحد لأنه اتحذف من جهاز تاني.', 'a restore that only deletes reports the delete')
  assert.equal(restoreLine({}, {}), null)
  assert.equal(restoreLine({ expenses: 3 }, 'en'), 'Restored from your account: 3 expenses.', 'the old two-argument call still works')
})

test('the English UI gets English, not an Arabic sentence in an English app', () => {
  assert.equal(removalLine({ expenses: 1 }, 'en'), 'Removed here: 1 expense. It was deleted on another device.')
  assert.equal(restoreLine({ expenses: 3 }, { family: 1 }, 'en'), 'Restored from your account: 3 expenses. Removed here: 1 family record. It was deleted on another device.')
  assert.equal(syncFailedLine({ expenses: 3 }, 'en'), '3 expenses have not uploaded yet. They are saved on this phone and will be sent when the connection is back.')
  for (const line of [removalLine({ expenses: 2 }, 'en'), restoreLine({ expenses: 3 }, {}, 'en'), syncFailedLine({ meds: 2 }, 'en'), syncUnreachableLine('en')]) {
    assert.ok(!ARABIC.test(line), 'no Arabic in the English line: ' + line)
  }
})

test('every line the sync can show uses Latin digits', () => {
  for (const line of [
    removalLine({ expenses: 1 }), removalLine({ expenses: 12, meds: 3 }), restoreLine({ expenses: 3 }, { khatma: 10 }),
    syncFailedLine({ expenses: 12 }), syncUnreachableLine(), removalLine({ expenses: 12 }, 'en'),
  ]) {
    assert.ok(line && !ARABIC_DIGITS.test(line), 'Arabic-Indic digits are banned everywhere but the Quran: ' + line)
  }
})

test('a record that never reached the account says so, and says it is still on the phone', () => {
  assert.equal(syncFailedLine({ expenses: 3 }), '3 مصروفات لسه ما اترفعوش. محفوظة على الموبايل وهنحاول تاني.')
  assert.equal(syncFailedLine({ expenses: 1 }), 'مصروف واحد لسه ما اترفعش. محفوظ على الموبايل وهنحاول تاني.')
  assert.equal(syncFailedLine({}), null, 'nothing failed, nothing to say')
  // It may not claim an upload: the thing that threw can be the read, and a phone with nothing
  // waiting to upload never attempted one.
  assert.equal(syncUnreachableLine(), 'مقدرناش نوصل لحسابك دلوقتي. اللي على الموبايل زي ما هو، وهنحاول تاني.')
  assert.ok(!syncUnreachableLine().includes('الرفع'), 'the neutral line must not say the upload failed')
  assert.ok(!syncUnreachableLine('en').toLowerCase().includes('upload'))
})

test('a restore that only deletes reports the delete through the store-facing helper', () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  const result = restoreLocalFromAccount({ remoteByCollection: { [SYNC_COLLECTIONS.expenses]: [DEAD_EXPENSE] }, storage })
  assert.equal(result.removedCount, 1)
  assert.equal(result.removedLine, 'اتشال من هنا مصروف واحد لأنه اتحذف من جهاز تاني.')
  assert.equal(result.line, result.removedLine, 'the one line a screen shows carries the delete')
})

test('the sync carries the delete to the screens, and reports no failure when nothing failed', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE, { ...LOCAL_EXPENSE, id: 'e2', amount: 60 }]) })
  const { api } = fakeFirestore({ 'users/uid-ahmed/expenses': [{ id: 'expenses_e1', data: { deleted: true, deletedAt: '2026-12-08T19:00:00.000Z' } }] })
  await withWindow(async (events) => {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(result.line, 'اتشال من هنا مصروف واحد لأنه اتحذف من جهاز تاني.')
    assert.equal(result.failedLine, null)
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.line, result.line)
    assert.equal(detail.failedLine, null)
    assert.deepEqual(detail.removed, { expenses: 1 })
    assert.equal(storage.getItem(SYNC_RUN_KEY), String(Date.parse('2026-12-08T20:00:00.000Z')), 'a clean run marks the day')
  })
})

test('a record the person just made that fails to upload is reported, not swallowed', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  const { api } = fakeFirestore({}, { failCommit: Object.assign(new Error('unavailable'), { code: 'unavailable' }) })
  await withWindow(async (events) => {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(result.ok, false)
    assert.equal(result.failedCount, 1)
    assert.deepEqual(result.failedByCollection, { expenses: 1 })
    assert.equal(result.failedLine, 'مصروف واحد لسه ما اترفعش. محفوظ على الموبايل وهنحاول تاني.')
    assert.equal(storage.getItem(SYNC_RUN_KEY), null, 'a failed run leaves the day unmarked, so the next open retries')
    assert.equal(storage.value('rfq_expenses_v1').length, 1, 'the record is still on the phone')
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.failedLine, result.failedLine)
    assert.equal(detail.failedCount, 1)
  })
})

test('a throw gets one immediate retry, and a retry that works says nothing at all', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  const flaky = flakyFirestore({}, 1)
  await withWindow(async (events) => {
    const result = await runUserDataSync({ user: account, storage, db: {}, api: flaky.api, session: { synced: true }, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(flaky.reads() > 1, true, 'the pass is retried once before anything is reported')
    assert.equal(result.ok, true, 'the retry is the result that counts')
    assert.equal(result.failedLine, null, 'a failure the retry survived is not the person\'s problem')
    assert.equal(result.unreachable, null)
    assert.equal(events.find((event) => event.type === SYNC_EVENT).detail.failedLine, null)
  })
})

test('a read that keeps throwing is reported instead of vanishing into a catch', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  const api = { collection: () => ({}), doc: () => ({}), getDocs: async () => { throw new Error('offline') } }
  await withWindow(async (events) => {
    // The session has already synced once here, which is the case where the person is owed a word:
    // the app was working a minute ago and is not now.
    const result = await runUserDataSync({ user: account, storage, db: {}, api, session: { synced: true }, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(result.ok, false)
    assert.equal(result.unreachable, 'offline')
    assert.equal(result.failedLine, syncUnreachableLine())
    assert.ok(!result.failedLine.includes('الرفع'), 'a failed read is not a failed upload')
    assert.equal(storage.getItem(SYNC_RUN_KEY), null)
    assert.equal(events.find((event) => event.type === SYNC_EVENT).detail.failedLine, syncUnreachableLine())
  })
})

test('the first pass of a launch that throws stays quiet, and a later pass that works earns the right to speak', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  // Ten failures: both passes of the first run are down, so it is a real failure and not a blip.
  const flaky = flakyFirestore({}, 10)
  await withWindow(async (events) => {
    const session = { synced: false }
    const first = await runUserDataSync({ user: account, storage, db: {}, api: flaky.api, session, now: Date.parse('2026-12-08T20:00:00.000Z') })
    assert.equal(first.unreachable, 'offline')
    assert.equal(first.failedLine, null, 'opening the app on a bad network is not a sync failure the person caused')
    assert.equal(events.find((event) => event.type === SYNC_EVENT).detail.failedLine, null)
    const healthy = fakeFirestore({})
    // A failed pass now holds the next attempt off for its retry window, so a second run in the same session
    // means the clock has moved that far: still the same day, still before any daily marker.
    const second = await runUserDataSync({ user: account, storage, db: {}, api: healthy.api, session, now: Date.parse('2026-12-08T20:00:00.000Z') + SYNC_RETRY_MS })
    assert.equal(second.ok, true)
    assert.equal(session.synced, true, 'a clean pass is what allows the next failure to be reported')
  })
})

test('a session that keeps failing says so on the second run, and one clean run clears the count', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([LOCAL_EXPENSE]) })
  const flaky = flakyFirestore({}, 40)
  await withWindow(async (events) => {
    const session = { synced: false, failures: 0 }
    const at = Date.parse('2026-12-08T20:00:00.000Z')
    const first = await runUserDataSync({ user: account, storage, db: {}, api: flaky.api, session, now: at })
    assert.equal(first.failedLine, null, 'the first failed run of a launch stays quiet')
    assert.equal(session.failures, 1)
    const second = await runUserDataSync({ user: account, storage, db: {}, api: flaky.api, session, now: at + SYNC_RETRY_MS })
    assert.equal(second.failedLine, syncUnreachableLine(), 'a second failed run is not a blip any more')
    assert.equal(session.failures, 2)
    const details = events.filter((event) => event.type === SYNC_EVENT).map((event) => event.detail)
    assert.equal(details[0].failedLine, null)
    assert.equal(details[1].failedLine, syncUnreachableLine(), 'the screen is told on the run that speaks')
    const healthy = fakeFirestore({})
    const third = await runUserDataSync({ user: account, storage, db: {}, api: healthy.api, session, now: at + 2 * SYNC_RETRY_MS })
    assert.equal(third.ok, true)
    assert.equal(session.synced, true)
    assert.equal(session.failures, 0, 'a clean run clears the count, so one blip later is quiet again')
  })
})

test('a screen shows the lines, in the app language, and the app mounts that screen', () => {
  const notice = read('../src/components/SyncNotice.jsx')
  assert.ok(notice.includes('SYNC_EVENT'), 'the notice must listen to the sync')
  assert.ok(notice.includes('restoreLine(detail.restored') && notice.includes('syncFailedLine(detail.failedByCollection'), 'the notice shows what moved and what failed')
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
