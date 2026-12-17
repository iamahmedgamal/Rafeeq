import test from 'node:test'
import assert from 'node:assert/strict'
import { SYNC_COLLECTIONS } from '../src/utils/userSync.js'
import { RESTORED_EVENTS } from '../src/utils/userDataSyncRunner.js'
import { PBKDF2_MIN_ITERATIONS, createVaultMeta, openVault } from '../src/utils/vaultCrypto.js'

test('cancelled family/meds collections are not read on every sync', () => {
  assert.equal('family' in SYNC_COLLECTIONS, false)
  assert.equal('meds' in SYNC_COLLECTIONS, false)
  assert.equal('family' in RESTORED_EVENTS, false)
  assert.equal('meds' in RESTORED_EVENTS, false)
})

test('a tampered low iteration count cannot weaken or open the vault', async () => {
  assert.equal(PBKDF2_MIN_ITERATIONS, 100000)
  const { meta } = await createVaultMeta('123456')
  assert.ok(await openVault('123456', meta))
  assert.equal(await openVault('123456', { ...meta, iterations: 1 }), null)
})
