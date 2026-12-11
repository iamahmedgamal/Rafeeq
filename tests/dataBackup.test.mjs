import test from 'node:test'
import assert from 'node:assert/strict'
import { createDataBackup, restoreDataBackup, BACKUP_KEYS } from '../src/utils/dataBackup.js'
const mem = (o = {}) => ({ d: { ...o }, getItem(k) { return k in this.d ? this.d[k] : null }, setItem(k, v) { this.d[k] = String(v) } })
test('backup round trip restores only known keys', async () => {
  const a = mem({ rfq_expenses_v1: '[{"id":"e1"}]', rfq_expenses_settings_v1: '{"startDay":1}', unrelated: 'x' })
  const file = await createDataBackup('secret1', a)
  assert(!file.includes('e1'))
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
