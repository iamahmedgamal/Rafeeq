import test from 'node:test'
import assert from 'node:assert/strict'
import { createDataBackup, restoreDataBackup, BACKUP_KEYS } from '../src/utils/dataBackup.js'
const mem = (o = {}) => ({ d: { ...o }, getItem(k) { return k in this.d ? this.d[k] : null }, setItem(k, v) { this.d[k] = String(v) } })
test('backup round trip restores only known keys', async () => {
  const a = mem({ rfq_expenses_v1: '[{"id":"e1"}]', rfq_expenses_settings_v1: '{"startDay":1}', unrelated: 'x' })
  const file = await createDataBackup('secret1', a)
  // Two base64 characters like e1 can appear in random ciphertext.
  assert.deepEqual(Object.keys(JSON.parse(file)).sort(), ['ct','format','iter','iv','salt','v'])
  assert(!file.includes('rfq_expenses_v1'))
  assert(!file.includes(a.d.rfq_expenses_v1))
  assert.notEqual(JSON.parse(file).ct, JSON.parse(await createDataBackup('secret1', a)).ct)
  const b = mem()
  assert.equal(await restoreDataBackup(file, 'secret1', b), 2)
  assert.equal(b.d.rfq_expenses_v1, '[{"id":"e1"}]')
  assert(!('unrelated' in b.d))
})
test('wrong password, bad file and short password fail safely', async () => {
  const file = await createDataBackup('secret1', mem({ rfq_expenses_v1: '[]' }))
  await assert.rejects(restoreDataBackup(file, 'nope123', mem()), /wrong_password/)
  await assert.rejects(restoreDataBackup('{}', 'secret1', mem()), /bad_file/)
  await assert.rejects(createDataBackup('123', mem()), /short_password/)
  assert(BACKUP_KEYS.includes('rfq_expenses_v1'))
})
test('restore rolls back both existing and previously missing data on quota failure', async () => {
  const [rows, prefs] = BACKUP_KEYS
  const file = await createDataBackup('secret1', mem({[rows]:'[]',[prefs]:'{}'}))
  for (const old of [{}, {[rows]:'[{"id":"old"}]'}]) {
    const target = mem(old)
    target.removeItem = k => { delete target.d[k] }
    target.setItem = (k,v) => { if (k === prefs) throw Error('quota'); target.d[k]=v }
    await assert.rejects(restoreDataBackup(file,'secret1',target),/restore_failed/)
    assert.deepEqual(target.d, old)
  }
})
test('invalid settings never overwrite good rows', async () => {
  const [rows,prefs] = BACKUP_KEYS
  const file = await createDataBackup('secret1',mem({[rows]:'[]',[prefs]:'[]'}))
  const target = mem()
  await assert.rejects(restoreDataBackup(file,'secret1',target),/bad_file/)
  assert.deepEqual(target.d,{})
})

test('an old backup without tombstones does not resurrect-strip its own rows', async () => {
  const [rows, , deleted] = BACKUP_KEYS
  // File made before tombstones travelled: rows only.
  const file = await createDataBackup('secret1', mem({[rows]:'[{"id":"e1"}]'}))
  const target = mem({[rows]:'[]', [deleted]:'[{"id":"e1","deletedAt":1}]'})
  target.removeItem = k => { delete target.d[k] }
  await restoreDataBackup(file, 'secret1', target)
  assert.equal(target.d[rows], '[{"id":"e1"}]')
  assert.equal(target.d[deleted], '[]', 'stale tombstone cleared with the restore')
  // And a current backup carries its tombstones through.
  const file2 = await createDataBackup('secret1', mem({[rows]:'[]', [deleted]:'[{"id":"e9","deletedAt":2}]'}))
  const target2 = mem()
  target2.removeItem = k => { delete target2.d[k] }
  await restoreDataBackup(file2, 'secret1', target2)
  assert.equal(target2.d[deleted], '[{"id":"e9","deletedAt":2}]')
})
