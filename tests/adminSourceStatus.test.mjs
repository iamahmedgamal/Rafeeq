import assert from 'node:assert/strict'
import test from 'node:test'
import { readAdminSource, sourceFailure, sourceHasData, sourceMessage } from '../src/admin/sourceStatus.js'

test('dashboard distinguishes verified zero, empty data, and inaccessible sources', async () => {
  assert.deepEqual(await readAdminSource(() => 0), { state: 'ready', value: 0 })
  assert.deepEqual(await readAdminSource(() => []), { state: 'empty', value: [] })
  assert.deepEqual(await readAdminSource(null), { state: 'forbidden', value: null })
  assert.equal(sourceHasData('empty'), true)
  assert.equal(sourceHasData('offline'), false)
})

test('dashboard reads are isolated and distinguish failures without displaying provider details', async () => {
  const separate = await Promise.all([
    readAdminSource(() => Promise.reject({ code: 'firestore/permission-denied', message: 'internal' })),
    readAdminSource(() => Promise.reject({ code: 'failed-precondition' })),
    readAdminSource(() => Promise.reject({ code: 'unavailable' })),
    readAdminSource(() => Promise.reject({ status: 500 })),
    readAdminSource(() => new Promise(() => {}), 10),
    readAdminSource(() => [{ id: 'demo' }])
  ])
  assert.deepEqual(separate.map(result => result.state), ['forbidden', 'configuration', 'offline', 'error', 'timeout', 'ready'])
  assert.ok(separate.slice(0, 5).every(entry => entry.value === null && !sourceMessage(entry.state).includes('internal')))
  assert.equal(sourceFailure({ status: 404 }), 'unavailable')
})
