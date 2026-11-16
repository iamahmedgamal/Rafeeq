import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AVATARS, AVATAR_FRAMES, getFrameById } from '../src/utils/communityProfile.js'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('v1.3.0 bumps version to 1.3.0 and build 130 consistently', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  assert.equal(pkg.version, '1.3.0')
  assert.equal(ver.version, '1.3.0')
  assert.equal(ver.build, 130)
  assert.equal(APP_VERSION, '1.3.0')
  assert.equal(APP_BUILD, 130)
})

test('v1.3.0 adds 8 Egyptian/Arab character avatars (38 total) and circular frames', () => {
  assert.equal(AVATARS.length, 38)
  assert.equal(AVATARS.filter(a => !a.proOnly && !a.vipOnly).length, 24)
  assert.ok(AVATAR_FRAMES.some(f => f.id === 'achievement'))
  assert.equal(getFrameById('emerald').id, 'emerald')
})

test('v1.3.0 supports Family Pro inheritance across api/family.js, pro.js, and Family.jsx', () => {
  const famApi = fs.readFileSync('api/family.js', 'utf8')
  const proJs = fs.readFileSync('src/utils/pro.js', 'utf8')
  const famJsx = fs.readFileSync('src/components/Family.jsx', 'utf8')
  const hhJsx = fs.readFileSync('src/components/FamilyHousehold.jsx', 'utf8')
  assert.ok(famApi.includes('resolveFamilyProExpiry') && famApi.includes('create_family') && famApi.includes('sync_pro'))
  assert.ok(proJs.includes('proExpiresAt') && proJs.includes('rfq_family_changed'))
  assert.ok(!famJsx.includes('{isPro?<FamilyHousehold'))
  assert.ok(hhJsx.includes('اشتراك Pro لفرد واحد'))
})

test('v1.3.0 supports clickable @mentions, FCM push on mentions/replies, compact SubscriptionCard, and calm Home/Services UI', () => {
  const comJsx = fs.readFileSync('src/components/Community.jsx', 'utf8')
  const comApi = fs.readFileSync('api/community.js', 'utf8')
  const subJsx = fs.readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  const appJsx = fs.readFileSync('src/App.jsx', 'utf8')
  const admJsx = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(comJsx.includes('openUserByUsername') && comJsx.includes('onMentionClick'))
  assert.ok(comApi.includes('sendFcmToUid') && comApi.includes('notifyUserInboxAndPush'))
  assert.ok(subJsx.includes('expanded') && subJsx.includes('الباقة الأساسية'))
  assert.ok(appJsx.includes('إيه اللي محتاج تخلصه النهارده؟') && appJsx.includes('خلينا نجهز الورق خطوة بخطوة') && appJsx.includes('topToast'))
  assert.ok(admJsx.includes('sidebarCollapsed') && admJsx.includes('disabledTabs') && admJsx.includes('welcomeTitle'))
})
