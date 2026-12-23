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
// the truth by the next person. What carries the limit is a number on the screen: how many rows sit inside how many
// loaded rows, plus the server's total, printed on every render whatever the filter is.
//
// 23 Dec 2026, review of the dashboard as a first-time admin: opening on «حسابات Google بس» left the table saying «مفيش
// صف مطابق في المحمّل» while the server held 1,261 accounts, and the reader had no way to know the screen was filtered.
// The instruction was to open on every sign-in method and let the filter be a choice. The rule above is unchanged: the
// numbers still say how much of the loaded rows and of the server the filtered view covers.
test('the users screen opens on every sign-in method and says what a filter covers', () => {
  assert.ok(users.includes("const [prov, setProv] = useState('all')"), 'the provider filter opens on every sign-in method (23 Dec 2026 review)')
  assert.ok(!users.includes("const [prov, setProv] = useState('google.com')"), 'the Google-only default that hid 1,261 accounts does not come back')
  assert.ok(!users.includes('Opens on everyone'), 'the comment that argued for the old default is gone')
  assert.ok(users.includes('<option value="all">{at(at(\'كل طرق التسجيل\'))}</option>'), 'every provider is still one click away')
  const line = users.split('\n').find(row => row.includes('users-count-line')) || ''
  assert.ok(line, 'the screen prints a count line')
  assert.ok(/\{prov !== 'all' &&/.test(line), 'the line appears only while a provider filter is applied')
  // 23 Dec 2026: the same number, said the way a reader can check it - the provider's rows inside the loaded rows, the
  // share marked as a share of the loaded rows, and the server's own counts named as the server's.
  assert.match(line, /من الصفوف المحمّلة \(\{loaded\} صف\): \{rows\}/, 'it says how many rows match the filter inside the loaded rows')
  assert.match(line, /rows:fmtNum\(provRows\)/, 'the matching rows come from the rows it loaded')
  assert.match(line, /loaded:fmtNum\(rows\.length\)/, 'and the denominator is the loaded rows, named as such')
  assert.match(line, /على الخادم: \{n\} حساب بالطريقة دي/, 'the server count names the method it counts')
  assert.match(line, /إجمالي الحسابات على الخادم \(كل الطرق\)/, 'the total names that it is every method')
  assert.match(line, /usersTotal/, 'it names the total the server reported')
  // 23 Dec 2026: the sentence names the source of each number, so the unread total says which total it could not read.
  assert.match(line, /إجمالي الحسابات على الخادم مش متاح دلوقتي/, 'an unread total says so instead of printing a number')
  assert.match(line, /لسه فيه صفحات مش محمّلة/, 'an unfinished load is named, so the count is never read as the population')
  // A filter that counts the first page only would print «6 من 50» and read as 12% of everyone. The screen used to page
  // the rest in by itself, up to forty pages - 1,261 records on the first open - which is the read budget the gate
  // above exists to protect. The rest of the pages come on a press, with the count line still saying the load is
  // unfinished (22 Dec 2026). The default filter is «كل طرق التسجيل» since the 23 Dec review, not Google.
  assert.ok(!users.includes('if (autoLoadRef.current >= 40) return'), 'the silent self-paging is gone')
  assert.match(users, /\{!usersPage\.done && onLoadMore && <button type="button" disabled=\{paging\} onClick=\{\(\) => onLoadMore\('users'\)\}/, 'the rest of the pages are a press')
  assert.match(users, /at\('حمّل 50 كمان'\)/, 'and the press says what it does')
})
