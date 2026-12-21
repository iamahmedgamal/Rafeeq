import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSaveOnChange, startSaveOnChange, SAVE_ON_CHANGE_EVENTS } from '../src/utils/saveOnChange.js'
import { EXPENSES_CHANGED_EVENT } from '../src/utils/expensesStore.js'

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const fakeWin = () => {
  const map = new Map()
  return {
    addEventListener: (type, fn) => { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn) },
    removeEventListener: (type, fn) => { map.get(type)?.delete(fn) },
    fire: type => [...(map.get(type) || [])].forEach(fn => fn()),
    count: type => (map.get(type) || new Set()).size,
  }
}

// 20 December 2026, the owner's example: add an expense, then wipe the phone. The row has to be on the account before the
// wipe, so a finished action saves immediately - the daily pass is a reconcile, not a save.

test('a change uploads its own collection at once, with no other collection touched', async () => {
  const calls = []
  const run = async args => { calls.push(args); return { ok: true, written: 1 } }
  const saveNow = createSaveOnChange({ user: { uid: 'u1' }, storage: {}, db: {}, run })
  await saveNow('expenses')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].only, 'expenses', 'one collection, not the whole pass')
})

test('two changes in flight: the second is not folded into the upload in flight, it gets its own upload after it lands', async () => {
  let resolveFirst
  const calls = []
  const run = args => { calls.push(args); return calls.length === 1 ? new Promise(r => { resolveFirst = r }) : Promise.resolve({ ok: true }) }
  const saveNow = createSaveOnChange({ user: { uid: 'u1' }, storage: {}, db: {}, run })
  const a = saveNow('expenses')
  await Promise.resolve()
  const b = saveNow('expenses')
  assert.equal(calls.length, 1, 'no second upload starts while the first is still in flight')
  resolveFirst({ ok: true })
  await Promise.all([a, b])
  await saveNow('expenses')
  // Three, not two: the contract changed on purpose. A change that arrives during an upload is not folded into it,
  // because folding it lost the edit when the run had already read the data. It marks the upload dirty and a second
  // upload starts once the one in flight lands - the second change is not dropped, it is deferred.
  // «التغيير اللي بيوصل أثناء رفع مش بيتطوى لأنه بيضيع؛ بيدخل رفعة تانية بعدها.»
  assert.equal(calls.length, 3, 'the change made during the upload runs again after it lands, then the third change runs')
})

test('the expenses change event is what fires the save', async () => {
  assert.equal(SAVE_ON_CHANGE_EVENTS[EXPENSES_CHANGED_EVENT], 'expenses')
  const calls = []
  const win = fakeWin()
  const detach = startSaveOnChange({ user: { uid: 'u1' }, storage: {}, db: {}, win, run: async a => { calls.push(a); return { ok: true } } })
  win.fire(EXPENSES_CHANGED_EVENT)
  await new Promise(r => setTimeout(r, 0))
  assert.equal(calls.length, 1)
  assert.equal(calls[0].only, 'expenses')
  detach()
  assert.equal(win.count(EXPENSES_CHANGED_EVENT), 0, 'the listener comes off with the screen')
})

test('a run that throws is reported, not thrown into the screen that saved', async () => {
  const saveNow = createSaveOnChange({ user: { uid: 'u1' }, storage: {}, db: {}, run: async () => { throw new Error('offline') } })
  const result = await saveNow('expenses')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'offline')
})

test('the targeted run skips the daily gate and reads one collection, not all of them', () => {
  const runner = read('src/utils/userDataSyncRunner.js')
  assert.match(runner, /if \(only\) \{/, 'the save-now path is decided before the daily gate')
  assert.match(runner, /only, written: targeted\?\.written/, 'and it answers in the shape the caller expects')
  const store = read('src/utils/userSyncStore.js')
  assert.match(store, /const collections = only \? \[only\] : Object\.values\(SYNC_COLLECTIONS\)/, 'one collection is read when one is asked for')
  const app = read('src/App.jsx')
  assert.match(app, /startSaveOnChange\(\{user:au,storage:localStorage,db,win:/, 'the app starts it for a signed-in account')
})
