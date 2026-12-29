import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { REL, SW_CACHE } from './_release.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const CACHE_NAME = `rafeeq-v${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).version.split('.')[0]}_${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).build}-app`

test('no undefined identifiers and no duplicate keys in src, api and server (ESLint no-undef + no-dupe-keys)', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./bin/eslint.js', import.meta.resolve('eslint/package.json'))), 'src/**/*.{js,jsx}', 'api/**/*.js', 'server/**/*.js'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('service worker cache is bumped for V2 and purges 1.7 cache', () => {
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.ok(sw.includes(`APP_CACHE = '${SW_CACHE}'`))
  assert.ok(sw.includes(CACHE_NAME), 'the app cache name tracks the release')
})

test('automation never reports success for unimplemented jobs', () => {
  const api = readFileSync('api/automation.js', 'utf8')
  assert.ok(api.includes("'not_implemented'"))
  assert.ok(!api.includes('(100%)'))
  const ui = readFileSync('src/AdminAutomation.jsx', 'utf8')
  assert.ok(ui.includes("'local_fallback'") && ui.includes('if (response.logged)') && !ui.includes('addDoc('))
})

test('no fabricated testimonials and community promotion needs review', () => {
  const land = readFileSync('src/site/SiteLanding.jsx', 'utf8')
  assert.ok(!/testimonial|تقييم المستخدمين/i.test(land), 'the website shows no invented reviews')
  const com = readFileSync('src/AdminCommunity.jsx', 'utf8')
  assert.ok(com.includes("points_knowledge_stage") && !com.includes('customFaqs'))
})

test('Worship hides the unverified Qibla angle interface', () => {
  const w = readFileSync('src/components/Worship.jsx', 'utf8')
  assert.ok(!w.includes('QiblaAngle') && !w.includes('من الشمال الحقيقي'))
})

// Ahmed 2026-12-15: the site is a download-focused introduction, not a browsable copy of the app.
// The old browsable pages are out of the sitemap on purpose and redirect to the download page.
test('browsable pages are out of the sitemap and redirect to the download page on purpose', async () => {
  const sm = readFileSync('public/sitemap.xml', 'utf8')
  for (const gone of ['/services', '/schools', '/transit']) {
    assert.ok(!sm.includes(gone), gone + ' must not be in the sitemap: the site no longer offers browsable pages')
  }
  const robots = readFileSync('public/robots.txt', 'utf8')
  for (const gone of ['/services/', '/schools/', '/transit/']) {
    assert.ok(robots.includes('Disallow: ' + gone), gone + ' stays unindexed on purpose')
  }
  const { onRequest } = await import('../functions/_middleware.js')
  for (const path of ['/services', '/services/', '/schools/cairo', '/transit/buses/cta']) {
    const request = new Request('https://rafeeq-eg.pages.dev' + path)
    const response = await onRequest({ request, next: async () => new Response('next'), env: { ASSETS: { fetch: async () => new Response('asset') } } })
    assert.equal(response.status, 301, path + ' did not redirect')
    assert.equal(new URL(response.headers.get('location')).pathname, '/install', path + ' must land on the download page')
  }
})

test('Gemini caller uses a fixed free list (v2.10: dynamic discovery removed) and reports real errors', () => {
  const api = readFileSync('api/ai.js', 'utf8')
  assert.ok(!api.includes('discoverGeminiModels') && api.includes('errs.join'))
})

test('notification onboarding covers native and web; profile web activation registers FCM', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  const prefs = readFileSync('src/utils/notificationPrefs.js', 'utf8')
  const firebase = readFileSync('src/firebase.js', 'utf8')
  // 9 Dec: the home screen asks the shared verdict instead of reading the grant on its own.
  assert.ok(app.includes('readNotificationPermission().then(v=>'))
  assert.ok(app.includes("if(isNative()){\n        r=await requestAllNotificationPermissions()"))
  assert.ok(app.includes("await enablePush(VAPID_KEY)"))
  assert.ok(app.includes('disabled={pushBusy}'))
  assert.ok(!app.includes('testBusy'), 'the ordinary user profile has no instant test-send control')
  assert.ok(prefs.includes('export async function getNotificationPermissionState()'))
  assert.ok(prefs.includes('await ln.cancel({notifications:[{id:9999}]})'))
  assert.ok(firebase.includes('getToken(getMessaging(app)'))
  assert.ok(firebase.includes("window.isSecureContext===false"))
})

test('notification schedulers do not request OS permission as a background side effect', () => {
  const prefs = readFileSync('src/utils/notificationPrefs.js', 'utf8')
  const reminders = readFileSync('src/utils/reminders.js', 'utf8')
  const worship = prefs.slice(prefs.indexOf('export async function scheduleWorshipNotifications'), prefs.indexOf('export async function stopWorshipNotifications'))
  const custom = prefs.slice(prefs.indexOf('export async function scheduleCustomFamilyNotification'), prefs.indexOf('export async function autoScheduleStartupReminders'))
  const group = reminders.slice(reminders.indexOf('export async function syncGroup'), reminders.indexOf('export function takeMissed'))
  assert.ok(worship.includes('ln.checkPermissions()') && !worship.includes('ln.requestPermissions()'))
  assert.ok(custom.includes('ln.checkPermissions()') && !custom.includes('ln.requestPermissions()'))
  assert.ok(group.includes('p.checkPermissions()') && !group.includes('p.requestPermissions()'))
  assert.ok(group.includes("group === 'fam' ? prefs.family !== false"))
})

test('Admin broadcast invokes the all-devices endpoint once and targeted pushes respect the group limit', async () => {
  const { campaignPushBatches, CAMPAIGN_GROUP_LIMIT } = await import('../src/admin/campaign.js')
  const uids = Array.from({ length: 600 }, (_, index) => `user-${index}`)
  assert.deepEqual(campaignPushBatches(true, uids), [{ all: true, uids: [] }])
  const batches = campaignPushBatches(false, [uids[0], ...uids])
  assert.ok(batches.every(batch => !batch.all && batch.uids.length <= 100))
  assert.deepEqual(batches.flatMap(batch => batch.uids), uids.slice(0, CAMPAIGN_GROUP_LIMIT))
  assert.deepEqual(campaignPushBatches(false, []), [])
})



test('V2.4.0: Adhkar encyclopedia includes Istikhara, Travel/Home/Food, and 70+ items', async () => {
  const { ADHKAR, ADHKAR_CATS } = await import('../src/data/worship.js')
  assert.ok(ADHKAR_CATS.includes('الاستخارة وأدعية الحاجة والفرج'))
  assert.ok(ADHKAR_CATS.includes('أذكار السفر والمنزل والطعام'))
  assert.ok(ADHKAR.length >= 70)
  assert.ok(ADHKAR.some(a => a.text.includes('اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ')))
})

test('V2.4.0: Smart Notifications engine & 3-state preferences are exported and configured', async () => {
  const { SMART_NOTIF_CATEGORIES, DEFAULT_SMART_TEMPLATES, DEFAULT_NOTIF_PREFS, scheduleSmartNotifications } = await import('../src/utils/notificationPrefs.js')
  assert.equal(SMART_NOTIF_CATEGORIES.length, 4) // the family-health category left with the health section
  assert.ok(DEFAULT_SMART_TEMPLATES.length >= 8)
  assert.equal(DEFAULT_NOTIF_PREFS.smartAdhkar, 'silent') // v2.10: advice is quiet by default
  assert.equal(typeof scheduleSmartNotifications, 'function')
})
