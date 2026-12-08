import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  startUserDataSync, announceRestored, RESTORED_EVENT, SYNC_RUN_KEY, SYNC_INTERVAL_MS,
} from '../src/utils/userDataSyncRunner.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map }
}

// A page that can be hidden and shown again, and a window that can take focus, so the triggers are
// fired the way the app fires them instead of being called directly.
const fakePage = () => {
  const listeners = new Map()
  const doc = {
    visibilityState: 'visible',
    addEventListener: (type, fn) => listeners.set('doc:' + type, fn),
    removeEventListener: (type) => listeners.delete('doc:' + type),
  }
  const win = {
    addEventListener: (type, fn) => listeners.set('win:' + type, fn),
    removeEventListener: (type) => listeners.delete('win:' + type),
    dispatchEvent: () => true,
  }
  doc.defaultView = win
  const fire = (key) => { const fn = listeners.get(key); if (fn) fn() }
  return { doc, win, listeners, fire }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const anonymous = { uid: 'uid-anon', isAnonymous: true }

// A run that records the call and marks the day the way the real one does, so the daily marker is
// part of what is under test rather than something the test works around.
const fakeRun = (storage, log, gate = null) => async ({ now }) => {
  log.push(now)
  if (gate) await gate
  storage.setItem(SYNC_RUN_KEY, String(now))
  return { ok: true, written: 0 }
}

test('the sync starts as soon as the account is known, without a screen asking for it', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  const at = Date.parse('2026-12-08T20:00:00.000Z')
  startUserDataSync({ user: account, storage, db: {}, doc: page.doc, win: page.win, now: () => at, run: fakeRun(storage, log) })
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(log, [at])
  assert.equal(storage.getItem(SYNC_RUN_KEY), String(at))
})

test('an anonymous session never runs and gets a stopper that does nothing', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  const stop = startUserDataSync({ user: anonymous, storage, db: {}, doc: page.doc, win: page.win, now: () => Date.now(), run: fakeRun(storage, log) })
  page.fire('doc:visibilitychange')
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(log, [])
  assert.equal(typeof stop, 'function')
  assert.doesNotThrow(stop)
})

test('coming back to the screen runs the sync once the day has turned over, and not before', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  let at = Date.parse('2026-12-08T20:00:00.000Z')
  startUserDataSync({ user: account, storage, db: {}, doc: page.doc, win: page.win, now: () => at, run: fakeRun(storage, log) })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 1)

  // Same day: the app comes back to the screen and the marker answers before any read happens.
  at += 60 * 60 * 1000
  page.fire('doc:visibilitychange')
  page.fire('win:focus')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 1, 'a check inside the same day must not run the sync again')

  // The next day, still open: the phone catches up with the other device without a restart.
  at += SYNC_INTERVAL_MS
  page.fire('doc:visibilitychange')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 2, 'a day later the foreground trigger must run it again')
  assert.equal(storage.getItem(SYNC_RUN_KEY), String(at))
})

test('a hidden page does not start a run', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  const at = Date.parse('2026-12-08T20:00:00.000Z')
  startUserDataSync({ user: account, storage, db: {}, doc: page.doc, win: page.win, now: () => at, run: fakeRun(storage, log) })
  await new Promise((resolve) => setImmediate(resolve))
  storage.map.delete(SYNC_RUN_KEY)
  page.doc.visibilityState = 'hidden'
  page.fire('doc:visibilitychange')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 1, 'a hidden page has no reader, so it must not pay for a sync')
})

test('two triggers while a run is in flight still make one run', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const at = Date.parse('2026-12-08T20:00:00.000Z')
  startUserDataSync({ user: account, storage, db: {}, doc: page.doc, win: page.win, now: () => at, run: fakeRun(storage, log, gate) })
  page.fire('doc:visibilitychange')
  page.fire('win:focus')
  release()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 1, 'a run already in flight must not be started twice')
})

test('stop() detaches the page, so a later return does nothing', async () => {
  const storage = memoryStorage()
  const page = fakePage()
  const log = []
  let at = Date.parse('2026-12-08T20:00:00.000Z')
  const stop = startUserDataSync({ user: account, storage, db: {}, doc: page.doc, win: page.win, now: () => at, run: fakeRun(storage, log) })
  await new Promise((resolve) => setImmediate(resolve))
  stop()
  assert.equal(page.listeners.size, 0, 'every listener the starter added must be removed')
  at += SYNC_INTERVAL_MS
  page.fire('doc:visibilitychange')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(log.length, 1)
})

test('a restore tells the screens that hold the records, and only for what it wrote', () => {
  const page = fakePage()
  const seen = []
  const original = page.win.dispatchEvent
  page.win.dispatchEvent = (event) => { seen.push(event.type); return original(event) }

  const names = announceRestored({ expenses: 2, family: 0 }, page.win)
  assert.deepEqual(names, ['rfq-expenses-changed'])
  assert.ok(seen.includes(RESTORED_EVENT))
  assert.ok(seen.includes('rfq-expenses-changed'))
  assert.ok(!seen.includes('rfq_family_changed'), 'a collection with nothing restored must not ring its screen')

  assert.deepEqual(announceRestored({}, page.win), [])
  assert.deepEqual(announceRestored(null, null), [], 'no window is not a crash')
})

test('the app wires the starter, so the triggers exist in the running app', () => {
  const app = read('../src/App.jsx')
  assert.ok(app.includes('startUserDataSync({user:au'), 'App must start the sync as a live watcher')
  assert.ok(!app.includes("runUserDataSync({user:au,storage:localStorage,db})"), 'the mount-only call must be gone')
  assert.ok(app.includes('return startUserDataSync('), 'the effect must hand back the stopper')
})
