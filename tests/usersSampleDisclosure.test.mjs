import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The disclosure said the table held the newest 1000 records «له آخر ظهور», while the query orders by firstSeen and
// drops everything before the launch cutoff. A reader who trusts the sentence believes the table holds the most
// recently active accounts, and that pre-launch accounts are in it. Both were false.
const users = fs.readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const read = admin.match(/users:canReadUsers\?async\(\)=>\(await readPage\('users',query\(col\('users'\)([^\n]*)/)

// 10 Dec: the parent replaced the sample design. The table must read the whole collection by paging on document id
// (no launch filter, no firstSeen ordering, which silently dropped every record without that field), and the counter
// must report the unfiltered server total. This test now pins the replacement instead of the design it replaced.
test('the users read pages the whole collection by document id, with no launch filter', () => {
  assert.ok(read, 'the users read is in Admin.jsx')
  assert.match(read[1], /orderBy\(documentId\(\)\)/)
  assert.match(read[1], /limit\(PAGE_SIZE\)/)
  assert.ok(!/firstSeen/.test(read[1]), 'the launch filter is gone from the users read')
  assert.ok(!/\.filter\(u=>sinceLaunch\(u\.firstSeen\)\)/.test(admin), 'no since-launch filter after the read')
  assert.match(admin, /usersTotal:canReadUsers\?\(\)=>cnt\(query\(col\('users'\)\)\)/)
})

test('the disclosure says every record is in the table, not a post-launch sample', () => {
  assert.ok(!users.includes('له آخر ظهور'), 'the old sentence is gone')
  assert.match(users, /مفيش سجل مستثنى/)
  assert.ok(!users.includes('بعد تاريخ الإطلاق'), 'the cutoff claim is gone from the users screen')
})

// The read pages by document id, so the table's order is decided on the client. Newest activity first, and a record
// with no lastSeen sits at the end instead of disappearing, which is what an orderBy on that field used to do.
test('the table sorts on the client by lastSeen, newest first, and keeps rows without it at the end', () => {
  assert.match(users, /const lastSeenMs = row =>/)
  assert.match(users, /const byLastSeen = \(a, b\) =>/)
  assert.match(users, /\.sort\(byLastSeen\)/)
  assert.match(users, /if \(left == null\) return 1/)
  assert.match(users, /return right - left/)
})
