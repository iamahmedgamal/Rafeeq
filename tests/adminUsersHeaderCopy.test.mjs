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
  assert.ok(users.includes("key: 'displayName', label: at('الحساب')"), 'the column is labelled as an account record')
})

// 2026-12-09: the screen used to open on every provider, with a comment arguing that starting filtered would make a
// handful of Google accounts read as the whole population. Ahmed asked for Google to be the default view, so the
// default changed and the comment went with it - a comment describing a default the screen no longer has is read as
// the truth by the next person. What carries the limit now is a number on the screen: how many Google rows sit inside
// how many loaded rows, plus the server's total, printed on every render whatever the filter is.
test('the users screen opens on Google and says how much of the population that is', () => {
  assert.ok(users.includes("const [prov, setProv] = useState('google.com')"), 'the provider filter opens on Google, the default Ahmed asked for on 9 Dec 2026')
  assert.ok(!users.includes("const [prov, setProv] = useState('all')"), 'the 15 Dec flip back to «الكل» does not come back')
  assert.ok(!users.includes('Opens on everyone'), 'the comment that argued for the old default is gone')
  assert.ok(users.includes('<option value="all">{at(at(\'كل طرق التسجيل\'))}</option>'), 'every provider is still one click away')
  const line = users.split('\n').find(row => row.includes('users-count-line')) || ''
  assert.ok(line, 'the screen prints a count line')
  assert.ok(/\{prov !== 'all' &&/.test(line), 'the line appears only while a provider filter is applied')
  assert.match(line, /\{rows\} من \{loaded\} محمّل.*rows:fmtNum\(provRows\),loaded:fmtNum\(rows\.length\)/, 'it says how many rows match the filter inside the loaded rows')
  assert.match(line, /usersTotal/, 'it names the total the server reported')
  assert.match(line, /الإجمالي مش متاح دلوقتي/, 'an unread total says so instead of printing a number')
  assert.match(line, /لسه فيه صفحات مش محمّلة/, 'an unfinished load is named, so the count is never read as the population')
  // A filter that counts the first page only would print «6 من 50» and read as 12% of everyone. While a provider is
  // selected the screen pages the rest in itself, with a guard, so the number under the toolbar counts every record.
  assert.match(users, /if \(autoLoadRef\.current >= 40\) return/, 'the self-paging stops at a guard')
  assert.match(users, /onLoadMore\('users'\)/, 'and it pages through the screen\'s own loader')
})
