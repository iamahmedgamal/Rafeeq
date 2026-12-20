import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { checkProfanity, DEFAULT_BLOCKED_WORDS } from '../src/utils/profanityFilter.js'

const read = p => fs.readFileSync(p, 'utf8')

test('Metro map modal supports pinch-to-zoom, pan/drag, and non-wrapping buttons', () => {
  const transit = read('src/components/Transit.jsx')
  assert.ok(transit.includes('metroPan'))
  assert.ok(transit.includes("mode:'pinch'"))
  assert.ok(transit.includes("mode:'pan'"))
  assert.ok(transit.includes('translate3d('))
  assert.ok(transit.includes('✕ إغلاق'))
})

test('Notifications include targetTab metadata and App.jsx deep-links notification taps to worship', () => {
  const prefs = read('src/utils/notificationPrefs.js')
  const rems = read('src/utils/reminders.js')
  const app = read('src/App.jsx')
  assert.ok(prefs.includes("targetTab: 'worship'"))
  assert.ok(rems.includes("targetTab: group === 'wor' ? 'worship'"))
  assert.ok(app.includes('localNotificationActionPerformed'))
  assert.ok(app.includes('pushNotificationActionPerformed'))
  assert.ok(app.includes('routeFromNotif'))
})

test('Support tickets capture appType, appVersion, deviceModel, countryName, city, and AdminDesk renders them', () => {
  const ipApi = read('api/ip.js')
  const app = read('src/App.jsx')
  const desk = read('src/AdminDesk.jsx')
  assert.ok(ipApi.includes('x-vercel-ip-country') && ipApi.includes('COUNTRY_NAMES_AR'))
  assert.ok(app.includes('appType,appVersion') && app.includes('deviceModel,screenRes'))
  assert.ok(desk.includes('cur.appType') && desk.includes('cur.deviceModel') && desk.includes('cur.countryName'))
})

test('SubscriptionCard offers no email fallback for a payment proof any more', () => {
  // Ahmed, 17 December 2026: the «فتح الإيميل» / «نسخ الإيميل» buttons, openEmailFallback and the paymentEmails list
  // are gone — the receipt is uploaded in the app and retried there. This test used to pin the mail body the fallback
  // built; it now pins the removal, so a stray mailto or a returning openEmailFallback turns it red.
  const sub = read('src/components/SubscriptionCard.jsx')
  assert.equal(sub.includes('mailto:'), false)
  assert.equal(sub.includes('openEmailFallback'), false)
})

test('AdminReferrals includes searchable per-user referral codes table and AdminOverview separates Google accounts, guests, active, and APK downloads', () => {
  const growth = read('src/admin/AdminGrowth.jsx')
  const overview = read('src/admin/AdminOverview.jsx')
  assert.ok(growth.includes('جدول أكواد الدعوة وإحصائيات كل عضو'))
  assert.ok(growth.includes('filteredCodeHolders'))
  assert.ok(overview.includes('حسابات مسجلة بـ Google'))
  assert.ok(overview.includes('زوار بدون حساب'))
  // Re-pinned 2026-12-20: the tile label no longer carries the launch placeholder; it reads «تنزيلات APK» and the
  // source line under it says what the number counts. The separation this test protects - APK downloads counted on
  // their own, apart from accounts, guests and active users - is unchanged.
  assert.ok(overview.includes("at('تنزيلات APK')"))
})

test('Profanity filter blocks expanded Arabic, Franco-Arab, and letter-stretched abuse while allowing clean text', () => {
  assert.ok(DEFAULT_BLOCKED_WORDS.length >= 150)
  assert.equal(checkProfanity('kosomk').ok, false)
  assert.equal(checkProfanity('يا شرمووووطة').ok, false)
  assert.equal(checkProfanity('ممكن اعرف خط المترو من رمسيس للمعادي؟').ok, true)
})

test('Privacy policy opens inside an in-app PfSheet with hardware back button support and static HTML has back buttons', () => {
  const app = read('src/App.jsx')
  const privHtml = read('public/privacy.html')
  const delHtml = read('public/delete-account.html')
  assert.ok(app.includes("onClick={()=>setSheet('privacy')}"))
  assert.ok(app.includes("open={sheet==='privacy'}"))
  assert.ok(app.includes('const panelRef=useModal(open,onClose)'))
  assert.ok(read('src/utils/modalStack.js').includes("addEventListener('popstate'"))
  assert.ok(privHtml.includes('href="/"'), 'the privacy back link does not return to the site home page')
  assert.ok(delHtml.includes('href="/"'), 'the delete-account back link does not return to the site home page')
})

test('Prayer location respects existing permissions and AdminReleases auto-reads public/version.json', () => {
  const worship = read('src/components/Worship.jsx')
  const growth = read('src/admin/AdminGrowth.jsx')
  const sw = read('public/firebase-messaging-sw.js')
  assert.ok(worship.includes('getCoordsIfAllowed'))
  assert.ok(growth.includes('syncFromManifest'))
  assert.ok(sw.includes('inferTargetUrl'))
})
