import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The disclosure said the table held the newest 1000 records «له آخر ظهور», while the query orders by firstSeen and
// drops everything before the launch cutoff. A reader who trusts the sentence believes the table holds the most
// recently active accounts, and that pre-launch accounts are in it. Both were false.
const users = fs.readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const read = admin.match(/users:canReadUsers\?async\(\)=>\(await readPage\('users',query\(col\('users'\)([^\n]*)/)

test('the users sample is read by first appearance, after the launch cutoff', () => {
  assert.ok(read, 'the users read is in Admin.jsx')
  assert.match(read[1], /orderBy\('firstSeen','desc'\)/)
  assert.match(read[1], /limit\(PAGE_SIZE\)/)
  assert.match(admin, /\.filter\(u=>sinceLaunch\(u\.firstSeen\)\)/)
})

test('the disclosure names that ordering and that cutoff', () => {
  assert.ok(!users.includes('له آخر ظهور'), 'the old sentence is gone')
  assert.match(users, /50 سجل في المرة بأول ظهور/)
  assert.match(users, /بعد تاريخ الإطلاق/)
})
