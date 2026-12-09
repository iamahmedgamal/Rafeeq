import test from 'node:test'
import assert from 'node:assert/strict'
import {
  shouldRunSync, runUserDataSync, deviceIdFor, SYNC_RUN_KEY, SYNC_DEVICE_KEY, SYNC_INTERVAL_MS,
  SYNC_ATTEMPT_KEY, SYNC_RETRY_MS,
} from '../src/utils/userDataSyncRunner.js'

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map }
}

// A fake firestore that accepts any write, so the runner can be checked without a network.
function fakeFirestore() {
  const commits = []
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async () => ({ docs: [] }),
    writeBatch: () => ({ set(ref, data) { commits.push({ path: ref.path, data }) }, async commit() {} }),
    setDoc: async (ref, data) => { commits.push({ path: ref.path, data }) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const anonymous = { uid: 'uid-anon', isAnonymous: true }

test('an anonymous session never runs, however long it has been', () => {
  const storage = memoryStorage()
  assert.equal(shouldRunSync(anonymous, storage, Date.now()), false)
  assert.equal(shouldRunSync(null, storage, Date.now()), false)
  assert.equal(shouldRunSync(account, storage, Date.now()), true)
})

test('a signed-in device runs once and then waits a day', () => {
  const storage = memoryStorage()
  const at = Date.parse('2026-12-05T10:00:00.000Z')
  storage.setItem(SYNC_RUN_KEY, String(at))
  assert.equal(shouldRunSync(account, storage, at + 60 * 60 * 1000), false)
  assert.equal(shouldRunSync(account, storage, at + SYNC_INTERVAL_MS), true)
})

test('the first sign-in uploads the local records and marks the day', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([{ id: 'e1', amount: 45, category: 'transport', note: 'مترو', date: '2026-12-05', createdAt: 1 }]) })
  const { api, commits } = fakeFirestore()
  const at = Date.parse('2026-12-05T10:00:00.000Z')
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at })
  assert.equal(result.ok, true)
  assert.equal(result.written, 1)
  assert.equal(commits.length, 1)
  assert.equal(commits[0].path.startsWith('users/uid-ahmed/expenses/'), true)
  assert.equal(storage.getItem(SYNC_RUN_KEY), String(at))
})

test('a second open the same day does not read or write anything', async () => {
  const storage = memoryStorage()
  const { api, commits } = fakeFirestore()
  const at = Date.parse('2026-12-05T10:00:00.000Z')
  await runUserDataSync({ user: account, storage, db: {}, api, now: at })
  const second = await runUserDataSync({ user: account, storage, db: {}, api, now: at + 60 * 60 * 1000 })
  assert.equal(second.skipped, true)
  assert.equal(second.written, 0)
  assert.equal(commits.length, 0)
})

test('a failed run does not mark the day, so the next open tries again', async () => {
  const storage = memoryStorage({ rfq_expenses_v1: JSON.stringify([{ id: 'e1', amount: 5, category: 'other', note: '', date: '2026-12-05', createdAt: 1 }]) })
  const api = { collection: () => ({}), doc: () => ({}), getDocs: async () => { throw new Error('offline') } }
  // It reports the failure instead of rejecting: a rejection used to vanish into the caller's .catch,
  // and nothing told the person whose record never left the phone.
  const at = Date.now()
  const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at })
  assert.equal(result.ok, false)
  assert.equal(result.unreachable, 'offline')
  assert.equal(storage.getItem(SYNC_RUN_KEY), null)
  // The attempt itself is remembered, so coming back to the screen a minute later does not run the whole pass
  // again to learn the same thing. The retry happens on its own clock, not on every visibility flip.
  assert.equal(storage.getItem(SYNC_ATTEMPT_KEY), String(at))
  assert.equal(shouldRunSync(account, storage, at + 60 * 1000), false)
  assert.equal(shouldRunSync(account, storage, at + SYNC_RETRY_MS), true)
})

test('the device id is made once and stays the same', () => {
  const storage = memoryStorage()
  const first = deviceIdFor(storage, () => 0.5)
  const second = deviceIdFor(storage, () => 0.9)
  assert.equal(first, second)
  assert.equal(storage.getItem(SYNC_DEVICE_KEY), first)
})
