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
  // changed on purpose: «مش متاح» covered a read that failed and a read that had not run with the
  // same words. The screen now names each state, so the assertion checks that both counts stay gated.
  assert.match(audience, /sources\.tokens==='ready'\?pushCount:\(sources\.tokens==='error'\?at\('القراءة فشلت'\):at\('لسه ما اتقرأتش'\)\)/, 'the push count names its state')
  assert.match(audience, /sources\.users==='ready'\?users\.length:\(sources\.users==='error'\?at\('القراءة فشلت'\):at\('لسه ما اتقرأتش'\)\)/, 'so does the loaded-users count')
  assert.ok(!audience.includes("'—'"), 'and no bare dash stands in for a value anywhere on the screen')
})

test('the health badge says what it counts', () => {
  // 18 Dec: the badge count goes through fmtNum in Muse's v4 so the digits localise; the badge still names the number.
  // 19 Dec (Muse's removal list): a reassurance («مفيش أخطاء») printed beside the warning it contradicts is gone; the
  // warning is named with its number and nothing else. A clean screen still says so plainly.
  assert.match(health, /at\('\{n\} قيمة مش منشورة رسميًا',\{n:(?:fmtNum\()?dataWarningSummary\.distinct/, 'warnings are named with their number')
  assert.match(health, /at\('\{n\} خطأ\{detail\}',\{n:(?:fmtNum\()?dataIssues\.length/, 'errors are named with their number')
  assert.match(health, /مفيش أخطاء ولا تحذيرات/, 'and a clean screen says so plainly')
  assert.ok(!health.includes("'الفحوص الهيكلية ناجحة'"), 'no green success badge that ignores the warnings')
})
