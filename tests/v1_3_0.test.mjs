import test from 'node:test'
import { REL, SW_CACHE } from './_release.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AVATARS, AVATAR_FRAMES, getFrameById } from '../src/utils/communityProfile.js'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('version is consistent across package, version.json and updater (2.3.0 / 256)', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  assert.equal(pkg.version, REL.version)
  assert.equal(ver.version, REL.version)
  assert.equal(ver.build, REL.build)
  assert.equal(APP_VERSION, REL.version)
  assert.equal(APP_BUILD, REL.build)
})

test('v1.3.0 adds 8 Egyptian/Arab character avatars (38 total) and circular frames', () => {
  assert.ok(AVATARS.length >= 38)
  assert.equal(AVATARS.filter(a => !a.proOnly && !a.vipOnly).length, 10)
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
  assert.ok(hhJsx.includes('اشتراك Pro لصاحب الأسرة'))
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
  assert.ok(fs.readFileSync('src/components/HomeHub.jsx','utf8').includes('إيه اللي محتاج تخلصه النهارده؟') && appJsx.includes('جهّز ورقك') && appJsx.includes('topToast'))
  assert.ok(admJsx.includes('sidebarCollapsed') && admJsx.includes('disabledTabs') && admJsx.includes('welcomeTitle'))
})

test('v1.3.0 fixes Worship SURAH_START_PAGES import, currency-isolated SubscriptionCard, dark Bottom Nav, and Admin revoke/visual User 360', () => {
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  const sub = fs.readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  const prm = fs.readFileSync('api/promo.js', 'utf8')
  const rad = fs.readFileSync('api/radar.js', 'utf8')
  const adm = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.match(w, /import \{[^}]*\bSURAH_START_PAGES\b[^}]*\} from '\.\.\/data\/worship'/)
  // the two currencies keep their own destination; both links now resolve through one shared helper
  assert.ok(sub.includes('instapayUrlFor(pricing)') && sub.includes('paypalUrlFor(pricing)') && sub.includes("selMethod === 'paypal'"))
  // 10 Dec (shell): the content no longer carries bottom padding at all. The app is a fixed viewport with one
  // scroller, and the mark's shelf and the tab bar are laid out under it, so clearance is structural instead of a
  // number that has to be kept in step with the bars. The intent - content never sits under the nav or the mark - is
  // what the assertions below check.
  assert.match(app, /flex h-\[100dvh\] w-full max-w-xl flex-col overflow-hidden/)
  assert.match(app, /data-testid="app-scroller" className="min-h-0 flex-1 overflow-y-auto/)
  assert.ok(!app.includes('dark:bg-[#111C21]/92') && app.includes('playNotificationChime'))
  assert.ok(prm.includes('admin_revoke_sub'))
  assert.ok(rad.includes('OFF_TOPIC_RE'))
  assert.ok(adm.includes('AVATARS.map') && adm.includes('BADGE_DEFS') && adm.includes('admin_revoke_sub'))
})
