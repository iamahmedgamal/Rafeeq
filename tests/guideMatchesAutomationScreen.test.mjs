// The usage guide tells staff what each screen can do. Three lines promised things the screens themselves deny:
// the automation toggles do not stop the server schedule, products are a directory of records and alternatives
// rather than cards, and the referral screen edits award points instead of just listing invites.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const guide = readFileSync(new URL('../src/admin/AdminGuide.jsx', import.meta.url), 'utf8')
const automation = readFileSync(new URL('../src/AdminAutomation.jsx', import.meta.url), 'utf8')

test('the guide does not promise the automation switch stops the server schedule', () => {
  assert.equal(guide.includes('وتشغّلها أو توقفها'), false)
  assert.ok(guide.includes('مش بيعطّل جدول الخادم'), 'the guide repeats what the screen says about the key')
  assert.ok(automation.includes('مش تعطيل لجدول الخادم'), 'the screen still says it')
})

test('the guide calls products a directory of records and alternatives', () => {
  assert.equal(guide.includes('البطاقات والمنتجات اللي بتظهر للمستخدم'), false)
  assert.ok(guide.includes('دليل المنتجات والبدائل'))
})

test('the guide says the referral screen sets award points', () => {
  assert.equal(guide.includes('تتابع الدعوات اللي اتبعتت'), false)
  assert.ok(guide.includes('نقاط الداعي والمدعو للتسجيلات الجديدة'))
})
