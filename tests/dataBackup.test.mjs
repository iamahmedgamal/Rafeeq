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
