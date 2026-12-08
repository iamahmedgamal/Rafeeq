import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
const confirmBlock = panel.slice(panel.indexOf('مراجعة الحملة'), panel.indexOf('مراجعة الحملة') + 2200)

test('the confirmation names the sending account', () => {
  assert.ok(confirmBlock.includes('الحساب المرسل:'), 'the sending account must be visible before sending')
  assert.ok(/الحساب المرسل:[\s\S]{0,160}confirmation\.by/.test(confirmBlock))
})

test('the confirmation carries a recipient count for both audiences', () => {
  assert.ok(/العدد اللي الشاشة تعرفه: \{confirmation\.loaded\|\|0\} سجل جمهور محمّل في العينة/.test(confirmBlock), 'an all-users send says how many records it read, and that it is a sample')
  assert.ok(/مجموعة من \$\{confirmation\.count\|\|confirmation\.uids\.length\} مستخدم/.test(confirmBlock), 'a selected send says how many people')
})

test('the plan handed to the dialog actually carries those two numbers', () => {
  assert.ok(/setConfirmation\(\{[^}]*count:targets\.length,loaded:users\.length/.test(panel))
})
