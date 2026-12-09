// «وصلنا اقتراحك واتحفظ» on a suggestion the server never received.
//
// Firestore here is local-first (firebase.js opens it with persistentLocalCache), so addDoc resolves
// as soon as the write is queued on the phone. Both community suggestion screens (a route and a stop)
// printed their success line and cleared the form on that promise. The rule now: the screen is told
// the suggestion arrived only once the server's own copy of the document exists, and a read that
// fails is a failure.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { addConfirmed, WRITE_NOT_CONFIRMED } from '../src/utils/confirmedWrite.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const fakeFs = ({ onServer = true, readThrows = false } = {}) => {
  const writes = []
  const api = {
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    addDoc: async (ref) => {
      writes.push(['addDoc', ref.path])
      return { path: `${ref.path}/new1`, id: 'new1' }
    },
    getDocFromServer: async () => {
      if (readThrows) throw new Error('unavailable')
      return { exists: () => onServer }
    },
  }
  return { api, writes }
}

test('a suggestion the server does not have is not «اتحفظ»', async () => {
  const { api, writes } = fakeFs({ onServer: false })
  await assert.rejects(
    () => addConfirmed({ db: {}, path: 'transitRoutes', payload: { name: 'خط' }, api }),
    (error) => error.message === WRITE_NOT_CONFIRMED,
  )
  assert.equal(writes.length, 1, 'the write was attempted; its resolution is what proved nothing')
})

test('a suggestion that could not be read back is a failure too', async () => {
  const { api } = fakeFs({ readThrows: true })
  await assert.rejects(
    () => addConfirmed({ db: {}, path: 'transitStops', payload: { name: 'موقف' }, api }),
    (error) => error.message === WRITE_NOT_CONFIRMED,
  )
})

test('a suggestion the server has comes back with its id', async () => {
  const { api, writes } = fakeFs({ onServer: true })
  assert.deepEqual(await addConfirmed({ db: {}, path: 'transitRoutes', payload: { name: 'خط' }, api }), { ok: true, id: 'new1' })
  assert.deepEqual(writes[0], ['addDoc', 'transitRoutes'])
})

test('both community screens confirm before they say the suggestion arrived', () => {
  const screen = read('../src/components/CommunityTransit.jsx')
  assert.ok(screen.includes("await addConfirmed({ db, path: 'transitRoutes'"), 'the route suggestion')
  assert.ok(screen.includes("await addConfirmed({ db, path: 'transitStops'"), 'the stop suggestion')
  assert.equal(screen.includes("await addDoc(collection(db, 'transitRoutes')"), false, 'no unchecked route write left')
  assert.equal(screen.includes("await addDoc(collection(db, 'transitStops')"), false, 'no unchecked stop write left')
  assert.ok(screen.includes("الاقتراح مابعتش"), 'and the failure sentence is still there for the reader')
})
