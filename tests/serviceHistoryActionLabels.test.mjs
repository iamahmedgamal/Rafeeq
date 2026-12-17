// The service history row printed the stored action verb raw ('save', 'delete', 'restore') in an otherwise Arabic
// line, and dropped a date that arrived as anything other than a Firestore Timestamp.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminServices.jsx', import.meta.url), 'utf8')

test('the history row names the action in the language of the screen', () => {
  assert.ok(src.includes("const actionLabels={save:'حفظ',delete:'إزالة',restore:'استعادة'}"))
  assert.ok(src.includes("{actionLabels[entry.action]?at(actionLabels[entry.action]):entry.action||at('نسخة قديمة')}"))
  assert.equal(src.includes('· {entry.action||at(\'نسخة قديمة\')}'), false, 'the raw verb is no longer the label')
})

test('a stored date is read whether it is a timestamp or a plain value', () => {
  assert.ok(src.includes('arDateTime(entry.archivedAt?.toDate?.()??entry.archivedAt,{lang})'))
})
