import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('no dashboard screen decides Pro from the stored profile flag', () => {
  const admin = read('src/Admin.jsx')
  const users = read('src/admin/AdminUsers.jsx')
  const overview = read('src/admin/AdminOverview.jsx')
  // the user panel's badge is derived from the subscription record, the way the app decides it
  assert.match(admin, /const user360Pro=user360\?proStatusOf\(user360\.sub\):null/)
  assert.match(admin, /const status=computeSubscriptionStatus\(sub\)/)
  assert.ok(!admin.includes("user360.cp.isPro?'PRO':'مجاني'"))
  // a stored flag that disagrees with the record is reported, not silently trusted
  assert.match(admin, /const user360FlagStale=Boolean\(/)
  // the users table, its Pro filter and its Pro count all read the subscription
  assert.match(users, /pro: computeSubscriptionStatus\(subs\.get\(u\.uid\)\)/)
  assert.match(users, /seg === 'pro' && !r\.pro\.isPro/)
  assert.match(users, /d\.subsLoaded \? rows\.filter\(r => r\.pro\.isPro\)\.length : null/)
  assert.ok(!/\br\.isPro\b/.test(users))
  // the overview's Pro stat is a subscriptions sample and says so
  assert.match(overview, /proUsersLoaded\?proUsersCount:null/)
  assert.match(overview, /اشتراكات Pro سارية في العينة/)
})

test('the Pro count cannot print before the subscription read lands', () => {
  const admin = read('src/Admin.jsx')
  const budget = read('src/admin/readBudget.js')
  assert.match(budget, /home:\['settings','subs'\]/)
  assert.match(budget, /users:\['users','profiles','usersTotal','subs'\]/)
  assert.match(budget, /subs:50/)
  assert.match(admin, /subs:\(\)=>readPage\('subs',query\(col\('subscriptions'\),limit\(PAGE_SIZE\)\)/)
  assert.match(admin, /subs:subs\.value\|\|\[\],subsLoaded:sourceHasData\(subs\.state\)/)
  assert.match(admin, /proUsersLoaded=\{\!\!d\.subsLoaded\}/)
})

test('grant and revoke move the subscription record, not only the profile flag', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /setUser360\(previous=>previous\?\.u\.uid===review\.uid\?\{\.\.\.previous,sub:/)
  assert.match(admin, /loadStatic\(false,\['profiles','payments','subs'\]\)/)
  // the panel reads the subscription doc alongside the user and profile docs
  assert.match(admin, /\['users','communityProfiles','subscriptions'\]\.map\(kind=>getDocFromServer/)
})
