import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const users = fs.readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')

// The screen counted «زوار بدون حساب» in the same viewport where its subtitle called the list
// «كل المستخدمين المسجلين». The heading has to describe what the list actually holds.
test('the users header describes guests as part of the list, not as registered users', () => {
  assert.ok(!users.includes('كل المستخدمين المسجلين'), 'the claim about registered users is gone')
  assert.ok(users.includes('كل سجلات الحساب: المسجّلين والزوار بدون حساب'), 'the header names both kinds of record')
})

test('the row column is not called a user when a guest sits in it', () => {
  assert.ok(users.includes("key: 'displayName', label: 'الحساب'"), 'the column is labelled as an account record')
})
