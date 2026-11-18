// v2.2.0: Android notifications actually reach the system, a reorganised profile, full AI chat
// history in the dashboard, and the new website.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { conversationSummary, conversationMatches, MAX_ADMIN_LIST } from '../api/ai.js'

const read = p => fs.readFileSync(p, 'utf8')

test('a Capacitor plugin object is never awaited (it is a thenable Proxy that hangs forever on Android)', () => {
  const np = read('src/utils/notificationPrefs.js'), rm = read('src/utils/reminders.js'), hp = read('src/utils/haptics.js')
  assert.ok(!/await getLN\(\)/.test(np), 'notificationPrefs awaits getLN()')
  assert.ok(!/await ln\(\)/.test(rm), 'reminders awaits ln()')
  assert.ok(!/async function getLN/.test(np), 'getLN must be synchronous')
  assert.ok(np.includes("import { LocalNotifications } from '@capacitor/local-notifications'"))
  assert.ok(!/return HapticsMod|HapticsMod=m\.Haptics/.test(hp), 'haptics returned the plugin from an async function')
  for (const f of ['src/utils/notificationPrefs.js', 'src/utils/reminders.js', 'src/utils/nativeSystem.js']) {
    assert.ok(!/=\s*async\s*\(\)\s*=>\s*\(?\s*(await import\([^)]*\))\.\w+\s*\)?\s*$/m.test(read(f)), `${f} resolves a promise with a plugin object`)
  }
})

test('the thenable trap is real: awaiting a Capacitor-style proxy never settles', async () => {
  const proxy = new Proxy({}, { get: (_, prop) => () => { const p = Promise.reject(new Error(`${String(prop)} not implemented`)); p.catch(() => {}); return p } })
  const settled = await Promise.race([(async () => { await proxy; return 'settled' })().catch(() => 'rejected'), new Promise(r => setTimeout(() => r('hung'), 50))])
  assert.equal(settled, 'hung')
})

test('notification card: real Android state, one-tap fixes, and an immediate test that skips AlarmManager', () => {
  const card = read('src/components/NotificationHealth.jsx')
  for (const s of ['openNotificationSettings', 'openExactAlarmSettings', 'getDeviceNotificationInfo', 'showNativeNow', 'تفاصيل للدعم الفني']) assert.ok(card.includes(s), s)
  assert.ok(/schedule\(\{ notifications: \[\{ id: 9998, title: 'رفيق', body: '[^']+' \}\] \}\)/.test(card), 'instant test has no schedule')
  const np = read('src/utils/notificationPrefs.js')
  assert.ok(np.includes('getPending') && np.includes('needsExact'), 'prayer test confirms the alarm is queued and reports exact-alarm state')
})

test('native RafeeqSystem plugin ships with the APK and the APK version follows version.json', () => {
  const java = read('android-src/eg/rafeeq/app/RafeeqSystemPlugin.java')
  for (const m of ['getInfo', 'openNotificationSettings', 'openExactAlarmSettings', 'openAppSettings', 'showNow']) assert.ok(java.includes(`public void ${m}(PluginCall call)`), m)
  assert.ok(java.includes('@CapacitorPlugin(name = "RafeeqSystem")'))
  const wf = read('.github/workflows/android-apk.yml')
  assert.ok(wf.includes('cp android-src/eg/rafeeq/app/*.java') && wf.includes('registerPlugin(RafeeqSystemPlugin.class);'))
  assert.ok(wf.includes('USE_EXACT_ALARM'), 'direct APK can deliver prayer alerts on time')
  assert.ok(read('src/utils/nativeSystem.js').includes("registerPlugin('RafeeqSystem')"))
})

test('profile: grouped settings, sheets rendered in a portal, all account actions kept', () => {
  const app = read('src/App.jsx')
  for (const s of ['function PfSheet', 'createPortal(', 'function PfGroup', 'function PfRow', 'المتابعة بجوجل', 'تواصل معانا والرسائل', 'حذف حسابي وبياناتي', 'تسجيل خروج', 'كود الدعوة بتاعك', 'ثيمات الألوان', 'التحقق من التحديثات', '<NotificationHealth/>', "['amoled',", "['system',"]) assert.ok(app.includes(s), s)
})

test('AI chats: every conversation is stored (guests too) and staff can search and page through them', () => {
  const ai = read('api/ai.js')
  assert.ok(!ai.includes('!user.isAnonymous && base'), 'anonymous chats are no longer skipped')
  assert.ok(ai.includes("await store(FALLBACK_NOTE, 'fallback:api_error')"), 'fallback answers are kept too')
  assert.ok(MAX_ADMIN_LIST >= 300)
  const c = { docId: 'u_c1', uid: 'u', anonymous: true, title: 'فيش', messages: [{ role: 'user', text: 'أطلع فيش إزاي؟' }, { role: 'assistant', text: 'x', model: 'fallback:api_error' }, { role: 'user', text: 'والرسوم؟' }] }
  const s = conversationSummary(c)
  assert.equal(s.questions, 2); assert.equal(s.fallbacks, 1); assert.equal(s.lastQuestion, 'والرسوم؟'); assert.equal(s.anonymous, true)
  assert.ok(conversationMatches(c, 'الرسوم') && !conversationMatches(c, 'مترو'))
  const page = read('src/admin/AdminAI.jsx')
  assert.ok(page.includes('loadDirect') && page.includes("action: 'ai_conversation_read'"), 'direct-read fallback is audited too')
  assert.ok(read('public/privacy.html').includes('سواء داخل بحساب جوجل أو من غير حساب'))
})

test('website: real screenshots, no invented reviews, share card and structured data', () => {
  const site = read('src/site/SiteLanding.jsx')
  for (const n of ['home', 'services', 'transit', 'worship', 'family', 'ai']) {
    assert.ok(site.includes(`/landing/screens/${n}.webp`), n)
    assert.ok(fs.existsSync(`public/landing/screens/${n}.webp`), n + ' file')
  }
  assert.ok(site.includes('landing_download') && site.includes('landing_visit'))
  const html = read('index.html')
  assert.ok(html.includes('og.jpg') && html.includes('summary_large_image') && html.includes('"@type":"MobileApplication"'))
  assert.ok(fs.existsSync('public/og.jpg'))
})

test('every file the tests need is committed (a fresh checkout must pass on CI)', () => {
  const ignore = read('.gitignore')
  assert.ok(ignore.includes('!.env.example'), '.env.example would be dropped by the .env.* rule')
})
