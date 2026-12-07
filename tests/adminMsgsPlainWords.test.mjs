// The audience screen explained itself in field names, and the health badge wore a green tick above 722
// warnings. Both are the same defect: the screen says something the data does not.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const audience = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
const health = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')

test('no raw field names in the Arabic explanation', () => {
  for (const phrase of ['بدون lastSeen', 'مستندات fcmTokens', 'من standalone', 'حسابات Auth']) {
    assert.ok(!audience.includes(phrase), `«${phrase}» is code, not a sentence for a person`)
  }
  assert.match(audience, /السجلات اللي ليها آخر ظهور مسجل/, 'it says «آخر ظهور» in words')
  assert.match(audience, /سجلات ربط الإشعارات/, 'and «سجلات ربط الإشعارات» for the push records')
})

test('an unread count names its state instead of a dash', () => {
  assert.match(audience, /sources\.tokens==='ready'\?pushCount:'مش متاح'/, 'the push count says it is unavailable')
  assert.match(audience, /sources\.users==='ready'\?users\.length:'مش متاحة'/, 'so does the loaded-users count')
  assert.ok(!audience.includes("'—'"), 'and no bare dash stands in for a value anywhere on the screen')
})

test('the health badge says what it counts', () => {
  assert.match(health, /مفيش أخطاء · \$\{dataWarnings\.length\} تحذير/, 'warnings are named with their number')
  assert.match(health, /\$\{dataIssues\.length\} خطأ/, 'errors are named with their number')
  assert.match(health, /مفيش أخطاء ولا تحذيرات/, 'and a clean screen says so plainly')
  assert.ok(!health.includes("'الفحوص الهيكلية ناجحة'"), 'no green success badge that ignores the warnings')
})
