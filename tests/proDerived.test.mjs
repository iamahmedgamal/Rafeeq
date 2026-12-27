import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('no dashboard screen decides Pro from the stored profile flag', () => {
  const admin = read('src/Admin.jsx')
  const users = read('src/admin/AdminUsers.jsx')
  const overview = read('src/admin/AdminOverview.jsx')
  // the user panel's badge is derived from the subscription record, the way the app decides it
  assert.match(admin, /const user360Pro=user360\?proStatusOf\(user360\.sub,lang\):null/)
  assert.match(admin, /const status=computeSubscriptionStatus\(sub\)/)
  assert.ok(!admin.includes("user360.cp.isPro?'PRO':'مجاني'"))
  // a stored flag that disagrees with the record is reported, not silently trusted
  assert.match(admin, /const user360FlagStale=Boolean\(/)
  // the users table, its Pro filter and its Pro count all read the subscription
  assert.match(users, /pro: computeSubscriptionStatus\(recordsRead\.has\(u\.uid\) \? subs\.get\(u\.uid\) : null\)/)
  assert.match(users, /seg === 'pro' && !r\.pro\.isPro/)
  assert.match(users, /اشتراكات Pro فعّالة/)
  assert.match(users, /Number\.isFinite\(d\.st\?\.subsCount\) \? d\.st\.subsCount : null/,'the users tab prints the same server count as the overview, not a count of the page')
  assert.ok(!/rows\.filter\(r => r\.pro\.isPro\)\.length/.test(users),'a page count is no longer printed as the Pro number')
  assert.ok(!/\br\.isPro\b/.test(users))
  // the overview's Pro stat is a server count of tier pro and status active, and its label says exactly that
  assert.match(overview, /proUsersLoaded\?proUsersCount:null/)
  assert.match(overview, /اشتراكات Pro فعّالة/)
  assert.match(overview, /من غير مراجعة تاريخ الانتهاء/)
  assert.ok(!/في العينة/.test(overview.split('اشتراكات Pro فعّالة')[0].slice(-80)), 'no sample wording left on the Pro stat')
})

test('the Pro count cannot print before the subscription read lands', () => {
  const admin = read('src/Admin.jsx')
  const budget = read('src/admin/readBudget.js')
  assert.match(budget, /home:\['settings','subsCount'\]/)
  assert.match(budget, /users:\['users','usersTotal','subsCount'\]/,'the users tab no longer reads the first page of profiles and subscriptions')
  // 24 Dec 2026: both subscription readers sit behind the payments permission, which is what firestore.rules gives those
  // documents (money path review, item 4). The rule this test guards did not change: the Pro count cannot print before
  // the read lands.
  assert.match(admin, /subs:canReadPayments\?\(\)=>readPage\('subs',query\(col\('subscriptions'\),limit\(PAGE_SIZE\)\)/)
  assert.match(admin, /subs:subs\.value\|\|\[\]/)
  assert.match(admin, /subsCount:canReadPayments\?\(\)=>cnt\(query\(col\('subscriptions'\),where\('tier','==','pro'\),where\('status','==','active'\)\)\):null/)
  assert.match(admin, /proUsersLoaded=\{Number\.isFinite\(d\.st\?\.subsCount\)\}/)
})

test('grant and revoke move the subscription record, not only the profile flag', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /setUser360\(previous=>previous\?\.u\.uid===review\.uid\?\{\.\.\.previous,sub:/)
  assert.match(admin, /loadStatic\(false,\['profiles','payments','subs'\]\)/)
  // the panel reads the subscription doc alongside the user and profile docs
  assert.match(admin, /can\(s,'payments'\)\?\['users','communityProfiles','subscriptions'\]:\['users','communityProfiles'\]/)
  assert.match(admin, /uKinds\.map\(kind=>getDocFromServer/)
})

// The users table shows 50 people; their records are looked up by id. Reading the first 50 documents of a collection
// and matching them against the page is what printed «مفيش سجل اشتراك» for people whose record sat outside that page.
test('the users tab reads the records of the people on the page, by id', () => {
  const admin = read('src/Admin.jsx')
  const users = read('src/admin/AdminUsers.jsx')
  assert.match(admin, /where\(documentId\(\),'in',chunk\)/)
  assert.match(admin, /for\(let i=0;i<need\.length;i\+=30\)/, 'the id lookup stays inside the 30-value in-clause limit')
  assert.match(admin, /const known=new Set\(dataSnapshot\.current\.recordUids\|\|\[\]\)/)
  assert.match(admin, /recordUids:\[\.\.\.new Set\(\[\.\.\.\(prev\.recordUids\|\|\[\]\),\.\.\.chunk\]\)\]/, 'a uid is marked read only after its records came back')
  assert.match(admin, /if\(selectedTab==='users'&&d\.usersLoaded\)void readUserRecords\(\)/)
  assert.match(users, /recordsRead: recordsRead\.has\(u\.uid\)/)
  // three states, not two: unread, read and empty, read and present
  assert.match(users, /\{r\.recordsRead \? \(r\.sub \?/)
  assert.match(users, /'مفيش سجل اشتراك'/)
  assert.match(users, />\{at\('لسه ما اتقراش'\)\}<\/span>/)
  assert.match(users, /title=\{at\('سجل الاشتراك لسه ما اتقراش'\)\}/, 'the unread cell says what is unread on hover')
  assert.ok(!/مش مقروء/.test(users), 'unread-as-a-message wording is gone from this cell')
  // a failed lookup says so instead of passing for empty
  assert.match(users, /\{d\.recordsError&&<p role="alert"/)
})
