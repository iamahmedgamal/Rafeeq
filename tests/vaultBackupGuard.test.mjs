import test from 'node:test'
import assert from 'node:assert/strict'
import {
  shouldWarnBeforeWipe, wipeWarningLine, staleBackupLine, markVaultBackup, lastVaultBackupAt,
  VAULT_BACKUP_MARK_KEY, BACKUP_STALE_DAYS,
} from '../src/utils/vaultBackupGuard.js'

const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), map }
}

test('a user with documents and no export is asked before anything is erased', () => {
  assert.equal(shouldWarnBeforeWipe({ documents: 3, lastBackupAt: 0 }), true)
})

test('a user with nothing in the vault is never stopped', () => {
  assert.equal(shouldWarnBeforeWipe({ documents: 0, lastBackupAt: 0 }), false)
  assert.equal(wipeWarningLine(0), null)
})

test('a recent export is not asked about twice', () => {
  const now = Date.parse('2026-12-05T10:00:00.000Z')
  assert.equal(shouldWarnBeforeWipe({ documents: 4, lastBackupAt: now - 2 * 86400000, now }), false)
  assert.equal(shouldWarnBeforeWipe({ documents: 4, lastBackupAt: now - (BACKUP_STALE_DAYS + 1) * 86400000, now }), true)
})

test('the line says the copy is only on the phone, in Egyptian Arabic and Western digits', () => {
  assert.equal(wipeWarningLine(1), 'عندك مستند واحد في الخزنة، والنسخة الوحيدة على التليفون. نزّل نسخة احتياطية الأول؟')
  assert.equal(wipeWarningLine(2), 'عندك مستندين في الخزنة، والنسخة الوحيدة على التليفون. نزّل نسخة احتياطية الأول؟')
  assert.equal(wipeWarningLine(7), 'عندك 7 مستندات في الخزنة، والنسخة الوحيدة على التليفون. نزّل نسخة احتياطية الأول؟')
  assert.equal(wipeWarningLine(25), 'عندك 25 مستند في الخزنة، والنسخة الوحيدة على التليفون. نزّل نسخة احتياطية الأول؟')
  assert.equal(/[٠-٩]/.test(wipeWarningLine(25)), false)
})

test('the vault screen line appears only when there is something to lose and nothing recent', () => {
  const now = Date.parse('2026-12-05T10:00:00.000Z')
  assert.equal(staleBackupLine({ documents: 0, now }), null)
  assert.equal(staleBackupLine({ documents: 2, lastBackupAt: now - 86400000, now }), null)
  assert.equal(staleBackupLine({ documents: 2, lastBackupAt: 0, now }), 'آخر نسخة احتياطية من الخزنة قديمة. نزّل نسخة جديدة تحسباً لأي حاجة.')
})

test('an export is remembered, and a storage that refuses it does not throw', () => {
  const storage = memoryStorage()
  const at = Date.parse('2026-12-05T10:00:00.000Z')
  assert.equal(lastVaultBackupAt(storage), 0)
  assert.equal(markVaultBackup(storage, at), true)
  assert.equal(storage.getItem(VAULT_BACKUP_MARK_KEY), String(at))
  assert.equal(lastVaultBackupAt(storage), at)
  assert.equal(markVaultBackup({ setItem: () => { throw new Error('full') } }), false)
  assert.equal(lastVaultBackupAt(null), 0)
})
