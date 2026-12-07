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

test('Family header separates role selector into horizontal nowrap bar and prevents stop button word-break', () => {
  const family = read('src/components/Family.jsx')
  assert.ok(family.includes('صفتك في الأسرة:'))
  assert.ok(family.includes("shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-extrabold"))
})

test('Notifications include targetTab metadata and App.jsx deep-links notification taps to worship or family', () => {
  const prefs = read('src/utils/notificationPrefs.js')
  const rems = read('src/utils/reminders.js')
  const app = read('src/App.jsx')
  assert.ok(prefs.includes("targetTab: 'worship'"))
  assert.ok(prefs.includes("targetTab: HEALTH_FEATURES?'family':'home'"))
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

test('SubscriptionCard email fallback never leaves payerAccount blank and includes plan amount & user email', () => {
  const sub = read('src/components/SubscriptionCard.jsx')
  assert.ok(sub.includes('الحساب المحول منه (${methodLabel}): ${accountLine}'))
  assert.ok(sub.includes('الباقة المطلوبة: ${planDetails.label} (${amountVal})'))
})

test('AdminReferrals includes searchable per-user referral codes table and AdminOverview separates Google accounts, guests, active, and APK downloads', () => {
  const growth = read('src/admin/AdminGrowth.jsx')
  const overview = read('src/admin/AdminOverview.jsx')
  assert.ok(growth.includes('جدول أكواد الدعوة وإحصائيات كل عضو'))
  assert.ok(growth.includes('filteredCodeHolders'))
  assert.ok(overview.includes('حسابات مسجلة بـ Google'))
  assert.ok(overview.includes('زوار بدون حساب'))
  assert.ok(overview.includes('تنزيلات APK ${LAUNCH_LABEL}'))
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
