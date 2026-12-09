// «عناصر بتظهر في المشاويري من غير ما أحمد يضيفها»: the rows themselves.
//
// A row deleted before deletes travelled is still a live document on the account, and the one-time
// cleanup in basketAdoption.js cannot remove it: by the time the cleanup runs, an earlier build has
// already restored the row onto this phone, and the cleanup keeps every row the phone has. So the
// account keeps them and every restore brings them back. These tests are about the one action that
// does remove them, and about the two ways it must not go wrong: emptying the phone before the
// account (the rows come straight back), and emptying the phone when the account write failed.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { documentIdFor, toDocument } from '../src/utils/userSync.js'
import { runUserDataSync, SYNC_RUN_KEY } from '../src/utils/userDataSyncRunner.js'
import { BASKET_ADOPTED_KEY, BASKET_HELD_KEY } from '../src/utils/basketAdoption.js'
import { clearAccountBasket } from '../src/utils/basketClear.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

function fakeFirestore(remote = {}, { failWrites = false } = {}) {
  const collectionOf = (path) => path.split('/').slice(0, 3).join('/')
  const docIdOf = (path) => path.split('/').pop()
  const apply = (path, data) => {
    const collection = collectionOf(path)
    const list = remote[collection] || (remote[collection] = [])
    const id = docIdOf(path)
    const existing = list.find((item) => item.id === id)
    if (existing) existing.data = { ...existing.data, ...data }
    else list.push({ id, data: { ...data } })
  }
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => {
      let pending = []
      return {
        set(ref, data) { pending.push({ path: ref.path, data }) },
        async commit() {
          for (const write of pending) apply(write.path, write.data)
          pending = []
        },
      }
    },
    setDoc: async (ref, data) => {
      if (failWrites) throw new Error('offline')
      apply(ref.path, data)
    },
  }
  return { api, remote }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }
const AT = '2026-12-09T06:00:00.000Z'

// The three errands he removed months ago, one at a time, before a delete could travel. They are
// still live documents on his account, and they are what he keeps seeing back in «مشاويري».
const deadRows = [
  { k: 'passport.x', svc: 'passport', name: 'جواز سفر', v: null, fee: 0, feePicked: false },
  { k: 'license.x', svc: 'license', name: 'رخصة قيادة', v: null, fee: 0, feePicked: false },
  { k: 'tax.x', svc: 'tax', name: 'مأمورية ضرائب', v: null, fee: 0, feePicked: false },
]

const accountHoldingDeadRows = () => {
  const remote = { 'users/uid-ahmed/expenses': [] }
  for (const row of deadRows) {
    const entry = { ...row, sourceKey: 'rfq_trips' }
    const id = documentIdFor('expenses', entry)
    remote['users/uid-ahmed/expenses'].push({
      id,
      data: toDocument('expenses', entry, { uid: account.uid, deviceId: 'phone', now: '2026-11-20T10:00:00.000Z' }),
    })
  }
  return remote
}

// The phone as an earlier build left it: the rows are back in the local basket, and the marker says
// this device has held a basket, so the one-time cleanup would have every reason to run.
const phoneHoldingThem = () => memoryStorage({
  rfq_trips: JSON.stringify(deadRows),
  [BASKET_HELD_KEY]: '1',
  [SYNC_RUN_KEY]: String(Date.parse('2026-12-08T06:00:00.000Z')),
})

const liveBasketDocuments = (remote) => (remote['users/uid-ahmed/expenses'] || [])
  .filter((item) => item.data?.sourceKey === 'rfq_trips' && item.data?.deleted !== true)

test('the rows that were deleted before tombstones are tombstoned once, and stay gone', async () => {
  const remote = accountHoldingDeadRows()
  const { api } = fakeFirestore(remote)
  const storage = phoneHoldingThem()

  const cleared = await clearAccountBasket({ user: account, db: {}, storage, api, deviceId: 'phone', now: AT })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.tombstoned, 3, 'every live basket document on the account gets a tombstone')
  assert.equal(liveBasketDocuments(remote).length, 0, 'the account holds no live basket row any more')
  assert.deepEqual(storage.value('rfq_trips'), [], 'and the phone stops showing them')
  assert.equal(storage.getItem(BASKET_ADOPTED_KEY), '1', 'the one-time cleanup will not run over it again')

  // The next ordinary sync must not put them back: the local list is empty, and the account's copies
  // are tombstones, which a restore reads as deleted rather than as records.
  await runUserDataSync({ user: account, storage, db: {}, api, win: null, now: Date.parse('2026-12-10T06:00:00.000Z') })
  assert.equal(liveBasketDocuments(remote).length, 0, 'nothing was uploaded again')
  assert.deepEqual(storage.value('rfq_trips'), [], 'and nothing came back down')
})

test('a phone that never held the basket restores nothing from it either', async () => {
  const remote = accountHoldingDeadRows()
  const { api } = fakeFirestore(remote)
  await clearAccountBasket({ user: account, db: {}, storage: memoryStorage(), api, deviceId: 'tablet', now: AT })

  const fresh = memoryStorage()
  await runUserDataSync({ user: account, storage: fresh, db: {}, api, win: null, now: Date.parse('2026-12-10T06:00:00.000Z') })
  const basket = fresh.value('rfq_trips')
  assert.ok(!Array.isArray(basket) || basket.length === 0, 'a new device must not inherit the dead rows')
})

test('a failed write leaves the phone exactly as it was, so nothing is lost and nothing re-uploads', async () => {
  const remote = accountHoldingDeadRows()
  const { api } = fakeFirestore(remote, { failWrites: true })
  const storage = phoneHoldingThem()
  await assert.rejects(() => clearAccountBasket({ user: account, db: {}, storage, api, deviceId: 'phone', now: AT }))
  assert.equal(storage.value('rfq_trips').length, 3, 'the local basket is untouched when the account was not written')
  assert.equal(liveBasketDocuments(remote).length, 3)
})

test('the screen offers it, and only where the basket is', () => {
  const app = read('../src/App.jsx')
  assert.ok(app.includes('clearBasketNow'), 'the basket screen must call it')
  const tripsView = app.slice(app.indexOf("if(view==='trips')"))
  assert.ok(tripsView.includes('clearBasketNow'), 'and the control belongs in «مشاويري», not on every screen')
  assert.ok(tripsView.includes('setTrips([])'), 'the screen has to empty itself too, or the next store writes the rows back')
})
