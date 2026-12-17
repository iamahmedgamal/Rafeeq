// One card, one source, one number per way of signing up. Auth answers with linked methods when it has been read, then
// the server summary answers with the method written on every record, and the loaded page is the last resort - its foot
// says so. A share of the 50 records this browser loaded is not the collection's share.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const overview = () => fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const admin = () => fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const users = () => fs.readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')

test('the people card reads Auth, then the server summary, then the loaded page', () => {
  const src = overview()
  assert.ok(src.includes("if (authStats?.byProvider) return Object.entries(authStats.byProvider)"))
  assert.ok(src.includes("{ label: 'حسابات مسجلة بـ Google', value: summary.usersGoogle }"))
  assert.ok(src.includes("{ label: 'زوار بدون حساب', value: summary.usersAnonymous }"))
  assert.ok(src.includes("{ label: 'طريقة دخول مش مسجّلة', value: summary.usersUnsplit }"))
  assert.ok(src.includes('return breakdown(users, providerOf, PROVIDER_LABELS)'))
  // The total is the collection's, not the page's.
  assert.ok(src.includes('total={authStats?.total ?? (summarySplit ? summary.usersTotal : users.length)}'))
})

test('the card names the source it used, and the sample foot stays for the fallback', () => {
  const src = overview()
  assert.ok(src.includes('من ملخص السيرفر: الطريقة المحفوظة في كل سجل، مش عينة السجلات المحمّلة'))
  assert.ok(src.includes("userScope.complete ? at('الطريقة المحفوظة في كل سجل مسجل من الإطلاق') : at('على {scope} بس · مش كل الحسابات', { scope: scopeLabel })"))
  assert.ok(src.includes('من نظام الدخول'))
})

// 2026-12-11: the owner's rule is one card, one source. The separate «طرق الدخول المسجلة» card is gone, so the same
// count cannot appear twice on the screen (once as a tile and once as a bar).
test('there is one people card, and no second card repeating its numbers', () => {
  const src = overview()
  assert.equal(src.includes('طرق الدخول المسجلة'), false)
  assert.equal(src.includes("title={at('الناس')}"), true)
  assert.equal((src.match(/<Card title=\{at\('الناس'\)\}/g) || []).length, 1)
})

// The activity number came back with a window shorter than the app has existed. lastSeen is written by syncUser() on
// every auth-state change (app open, sign-in), so seven days of it is real "opened the app this week".
test('the seven-day activity count is a server count and says what it measures', () => {
  const a = admin()
  assert.ok(a.includes('const since7=Timestamp.fromMillis(Date.now()-7*86400000)'))
  assert.ok(a.includes("where('lastSeen','>=',since7)"))
  assert.ok(a.includes('active7'))
  assert.equal(a.includes('since30'), false, 'the 30-day cutoff is gone')
  assert.equal(users().includes('active30'), false)
  const src = overview()
  assert.ok(src.includes("label={at('نشطين آخر 7 أيام')}"))
  assert.ok(src.includes("Number.isFinite(uc?.active7)?fmtNum(uc.active7):at('لسه')"))
  assert.ok(src.includes('lastSeen بيتكتب مع كل فتح أو دخول'))
})
