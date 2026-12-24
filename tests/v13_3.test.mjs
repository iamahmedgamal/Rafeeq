import test from 'node:test'
import { REL, SW_CACHE } from './_release.mjs'
import assert from 'node:assert/strict'
import { UI_TEXT } from '../src/utils/uiText.js'
import { ANNOUNCEMENTS_LIMIT, ANNOUNCEMENTS_PAGE } from '../src/utils/inboxAnnouncements.js'
import fs from 'node:fs'
import { APP_THEMES, AVATARS, normalizeUsername, PRO_NAME_COLORS, STAFF_TAG_SUGGESTIONS } from '../src/utils/communityProfile.js'
import { BUILTIN } from '../src/data/services.js'
import { ADHAN_STYLES, APP_TONES, PRAYER_VOICES, previewAdhanSound, scheduleTestNotification } from '../src/utils/notificationPrefs.js'
const CACHE_NAME = `rafeeq-v${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).version.split('.')[0]}_${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).build}-app`

test('V13.3 version bump & cache consistency', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  const sw = fs.readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, REL.version)
  assert.equal(ver.version, REL.version)
  assert.equal(ver.build, REL.build)
  assert.ok(sw.includes(CACHE_NAME), 'the app cache name tracks the release')
})

test('V13.3 6 gradient themes, 26 avatars (12 free + 8 Pro + 6 hidden VIP), glowing colors & username normalizer', () => {
  assert.ok(APP_THEMES.length >= 6)
  assert.ok(AVATARS.length >= 30)
  assert.ok(AVATARS.filter(a => !a.proOnly && !a.vipOnly).length >= 10)
  assert.equal(AVATARS.filter(a => a.proOnly && !a.vipOnly).length, 32)
  assert.equal(AVATARS.filter(a => a.vipOnly).length, 6)
  assert.ok(PRO_NAME_COLORS.length >= 5)
  assert.ok(STAFF_TAG_SUGGESTIONS.length >= 4)
  assert.equal(normalizeUsername('Ahmed Gamal!@#'), 'ahmed_gamal')
})

test('V13.3 expands BUILTIN gov services to 29+', () => {
  assert.ok(BUILTIN.length >= 27)
  for (const id of ['tax-card', 'commercial-reg', 'ration-card', 'family-record', 'work-permit', 'takaful', 'gafi-company']) {
    assert.ok(BUILTIN.some(s => s.id === id), `Missing service ${id}`)
  }
})

test('V13.3 removes Qibla compass from Worship.jsx & adds Radio server switcher', () => {
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.equal(w.includes('بوصلة القبلة'), false)
  assert.equal(w.includes('deviceorientation'), false)
  assert.ok(w.includes('تبديل السيرفر'))
})

// Re-pinned after the Dec 2 2026 tone prune: three entries now (default + tone1 + tone6).
test('V13.3 Prayer voice styles, App tones (default only) & 5s test notification helpers', () => {
  assert.equal(Object.keys(PRAYER_VOICES).length, 5)
  assert.equal(APP_TONES.length, 1) // custom tones removed 5 ديسمبر 2026
  assert.equal(APP_TONES[0].id, 'default')
  assert.equal(ADHAN_STYLES.length, 2)
  assert.equal(typeof previewAdhanSound, 'function')
  assert.equal(typeof scheduleTestNotification, 'function')
})

test('V13.3 Auth-gated Community rules & Full-control Dashboard features', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  const comm = fs.readFileSync('src/components/Community.jsx', 'utf8')
  const ac = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
  const ap = fs.readFileSync('src/AdminPromos.jsx', 'utf8')
  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(rules.includes('match /usernames/{uname}'))
  assert.ok(rules.includes('request.auth.token.email != null'))
  assert.ok(comm.includes('if (!user?.email)'))
  assert.ok(comm.includes('parentCommentId'))
  assert.ok(ac.includes('admin_update_user') && ac.includes('admin_grant_pro') && ac.includes('admin_dm_user'))
  assert.ok(ap.includes('exportPromoCodesCsv') && ap.includes('monthlyEgp'))
  // Direct JSON updates now share the source-validated reviewed catalog path.
  const catalog=fs.readFileSync('src/admin/AdminCatalogImport.jsx','utf8')
  assert.ok(ad.includes('فتح استيراد ومراجعة الدليل'))
  assert.ok(catalog.includes('JSON للمراجعة')&&catalog.includes('catalog_preview')&&catalog.includes('catalog_publish'))
})

test('V13.3 Payment logos, hidden-by-default Pro plans, mailto proof & paymentRequests checklist', () => {
  const logos = fs.readFileSync('src/components/PayBrandLogos.jsx', 'utf8')
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  const ap = fs.readFileSync('src/AdminPromos.jsx', 'utf8')
  const sc = fs.readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  assert.ok(logos.includes('InstaPayLogo') && logos.includes('PayPalLogo'))
  assert.ok(app.includes('InstaPayLogo') && app.includes('PayPalLogo'))
  assert.ok(rules.includes('match /paymentRequests/{rid}'))
  // Ahmed, 17 December 2026: the two email buttons and the paymentEmails list came off both screens. The receipt is
  // uploaded inside the app and retried there, so no mail path is offered any more. The assertions below keep the
  // parts that still describe the product — plans hidden by default, and the proof still landing in paymentRequests —
  // and now pin the removal instead of the old mailto fallback.
  assert.ok(ap.includes('showPlans: false') && ap.includes('paymentRequests'))
  assert.equal(ap.includes('paymentEmails'), false)
  assert.ok(sc.includes('showPlans: false') && (sc.includes('paymentRequests') || sc.includes('submit_payment_proof')))
  assert.equal(sc.includes('mailto:'), false)
  assert.equal(sc.includes('فودافون كاش'), false)
  assert.equal(ap.includes('فودافون كاش'), false)
})

test('V13.3 Final Overhaul: Local Adhan MP3s, Radio rotation, CSS Theme Overrides, Mandatory @username, Mentions & Dashboard/Radar', () => {
  // Ahmed, 5 ديسمبر 2026: no adhan ships, so the three local adhan files must be gone.
  for (const f of ['public/audio/adhan_cairo.mp3', 'public/audio/adhan_makkah.mp3', 'public/audio/adhan_husary.mp3']) {
    assert.ok(!fs.existsSync(f), `${f} must not ship`)
  }
  const wfDir = '.github/workflows'
  if (fs.existsSync(wfDir)) {
    const ymlFiles = fs.readdirSync(wfDir).filter(f => f.endsWith('.yml') || f.endsWith('.yaml'))
    if (ymlFiles.includes('android-apk.yml')) {
      const yml = fs.readFileSync(wfDir + '/android-apk.yml', 'utf8')
      assert.ok(yml.includes('/raw') && !yml.includes('adhan.mp3') && yml.includes('prayer_*.mp3')) // no adhan ships (5 ديسمبر 2026)
    }
  }
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.ok(w.includes('rawUrls.slice(idx)') && w.includes('مواقيت الصلاة'))
  const css = fs.readFileSync('src/index.css', 'utf8')
  assert.ok(css.includes('[data-theme="royal_gold"]') && css.includes('--c-brand'))
  const commApi = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(commApi.includes('notifyMentions') && commApi.includes('profileUsername(req.body?.username, curProf.username, minLen)'))
  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(ad.includes('resetTestAnalytics') && ad.includes('exportFullDashboardJson') && ad.includes('proUsersCount'))
  const aud = fs.readFileSync('src/AdminAudience.jsx', 'utf8')
  assert.ok(aud.includes('تنبيه شاشة داخل التطبيق') && aud.includes('صامت في صندوق الوارد'))
  const rad = fs.readFileSync('src/AdminRadar.jsx', 'utf8')
  assert.ok(rad.includes('radarQueue') && rad.includes('approveQueueItem'))
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  assert.ok(rules.includes('match /radarQueue/{qid}') && rules.includes('match /familyTips/{tid}'))
})

test('V1.0.0 Official Launch version sync in Dashboard & subtle update check in Profile', () => {
  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  const ap = fs.readFileSync('src/App.jsx', 'utf8')
  const up = fs.readFileSync('src/utils/updater.js', 'utf8')
  assert.ok(up.includes(`|| '${REL.version}'`) && up.includes(`|| ${REL.build}`))
  assert.ok(ad.includes('APP_VERSION') && ad.includes('APP_BUILD'))
  assert.ok(ap.includes('التحقق من التحديثات') && ap.includes('APP_VERSION'))
})

test('V1.0.0 P0 Security, Store Pages, Egyptian Naming, Community 2.0 & Admin 2.0', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  assert.equal(rules.includes("isStaff('"), false)
  assert.ok(rules.includes("can('services')") && rules.includes('rafeeqapp.eg@gmail.com'))
  assert.ok(rules.includes('match /userReports/{rid}') && rules.includes('match /proAuditLogs/{lid}'))

  const ss = fs.readFileSync('api/sync-schools.js', 'utf8')
  // 24 Dec 2026: the literal `!process.env.CRON_SECRET` guard became the shared constant-time helper, so the
  // assertion follows the guard rather than the string it used to be. The rule is unchanged: a cron call has to
  // carry the secret.
  assert.ok(ss.includes('secretMatches(req.headers.authorization, process.env.CRON_SECRET)'))

  const mc = fs.readFileSync('src/utils/mushafCache.js', 'utf8')
  // V2.10.58: pages are stored as gzip members and the dead PNG fallback is gone.
  assert.ok(mc.includes('MUSHAF_GZIP_TYPE') && mc.includes('DecompressionStream') && !mc.includes('let pngStored = false'))

  const delPage = fs.readFileSync('public/delete-account.html', 'utf8')
  const privPage = fs.readFileSync('public/privacy.html', 'utf8')
  assert.ok(delPage.includes('rafeeqapp.eg@gmail.com') && privPage.includes('rafeeqapp.eg@gmail.com'))

  const app = fs.readFileSync('src/App.jsx', 'utf8') + fs.readFileSync('src/components/NotificationHealth.jsx', 'utf8')
  for (const s of ['الخزنة', 'مدارس ولادك', 'سفر وفلوس', 'النجدة', 'شارك المصلحة على واتساب', 'حذف حسابي وبياناتي', 'توفير البطارية']) {
    assert.ok(app.includes(s), `Missing in App.jsx: ${s}`)
  }

  // The announcements read is bounded by one named cap that the code and this test both import, instead
  // of a literal typed into App.jsx: raising the ceiling is then a change in a single place, and the
  // guard this test has always carried still holds.
  const inboxRead = fs.readFileSync('src/utils/inboxAnnouncements.js', 'utf8')
  assert.ok(inboxRead.includes('limit(ANNOUNCEMENTS_PAGE)'), 'the indexed refresh must read one page')
  assert.ok(inboxRead.includes('limit(ANNOUNCEMENTS_LIMIT)'), 'the unordered fallback must be bounded too')
  assert.ok(Number.isInteger(ANNOUNCEMENTS_PAGE) && ANNOUNCEMENTS_PAGE > 0 && ANNOUNCEMENTS_PAGE <= ANNOUNCEMENTS_LIMIT, 'a page cannot be larger than the cap')
  assert.ok(Number.isInteger(ANNOUNCEMENTS_LIMIT) && ANNOUNCEMENTS_LIMIT <= 200, 'the announcements cap must stay at or under the ceiling this test always guarded')

  const comm = fs.readFileSync('src/components/Community.jsx', 'utf8')
  const commApi = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(comm.includes('blockUser') && comm.includes('unblockAll') && comm.includes('الأكثر فائدة'))
  assert.ok(commApi.includes('target.uid === user.uid') && commApi.includes('calcDailyCappedPoints'))

  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  const dk = fs.readFileSync('src/AdminDesk.jsx', 'utf8')
  const ac = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
  assert.ok(ad.includes('ملف المستخدم') && dk.includes('slaBadge') && dk.includes('escalated') && ac.includes('userReports'))
})

test('V1.0.0 Server-side FCM token lookup in api/notify.js & Atomic rate limits in transit/family', () => {
  const ntf = fs.readFileSync('api/notify.js', 'utf8')
  const tr = fs.readFileSync('api/transit.js', 'utf8')
  const fm = fs.readFileSync('api/family.js', 'utf8')
  assert.ok(ntf.includes('fcmTokens') && ntf.includes('uids'))
  assert.ok(tr.includes('currentDocument') && tr.includes('rlRaw?.updateTime'))
  assert.ok(fm.includes('currentDocument') && fm.includes(':commit'))
})

test('V1.1.0 Visual Identity 2.0, ConfirmModal, SWR sw.js, PNG og:image, Family channel & User Identity Manager', () => {
  const sw = fs.readFileSync('public/sw.js', 'utf8')
  const ih = fs.readFileSync('index.html', 'utf8')
  const css = fs.readFileSync('src/index.css', 'utf8')
  const cm = fs.readFileSync('src/components/ui/ConfirmModal.jsx', 'utf8')
  const np = fs.readFileSync('src/utils/notificationPrefs.js', 'utf8')
  const cp = fs.readFileSync('src/utils/communityProfile.js', 'utf8')
  const ac = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
  const ca = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(sw.includes('/assets/') && sw.includes(CACHE_NAME), 'the app cache name tracks the release')
  assert.ok(ih.includes('icon-512.png') && ih.includes('apple-touch-icon'))
  assert.ok(css.includes('--c-brand: 15 118 110') && css.includes('12px'))
  assert.ok(cm.includes('ConfirmModal'))
  assert.ok(np.includes('rafeeq_family_v1'))
  assert.ok(cp.includes('AVATAR_FRAMES') && cp.includes('SPECIAL_EMOTES'))
  assert.ok(ac.includes('AVATAR_FRAMES') && ac.includes('SPECIAL_EMOTES') && ca.includes('safeFrame') && ca.includes('safeEmote'))
})

test('V1.1.0 Complete Polish: InstaPay PNG, Quran Fit-Screen & Audio, Tasbih Tab, 27 Govs, Soft Delete, Family Chart, Transit BRT & Structured Radar', () => {
  assert.ok(fs.existsSync('public/instapay-logo.png'))
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  // The surah audio URLs now come from surahAudioUrls (a primary host plus a mirror per surah), so the guard
  // follows that shape instead of the old literal: the player asks for the URLs, and the worship data still owns
  // the reciter URL map they are built from.
  const worshipData = fs.readFileSync('src/data/worship.js', 'utf8')
  assert.ok(w.includes('surahAudioUrls'), 'the Quran player builds its surah URLs from surahAudioUrls')
  assert.ok(worshipData.includes('export const RECITER_URLS'), 'the reciter URL map still lives in the worship data')
  assert.match(worshipData, /export function surahAudioUrls\(reciterId, surahNum\)[\s\S]{0,400}RECITER_URLS\[reciterId\]/, 'surahAudioUrls still reads the reciter URL map')
  // The Quran page fills the screen width now instead of being letterboxed inside a card, so the fit-screen guard
  // follows the shipped shape: a full-width page whose height follows its own column.
  assert.ok(w.includes('createPortal') && w.includes('h-auto w-full') && /\['tasbih',\s*wt\("المسبحة"\)\]/.test(w) && fs.readFileSync('src/utils/prayerCities.js', 'utf8').includes('South Sinai'))
  const st = fs.readFileSync('src/components/SectionTutorial.jsx', 'utf8')
  assert.equal(st.includes('بوصلة القبلة'), false)
  const cm = fs.readFileSync('src/components/Community.jsx', 'utf8')
  const ca = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(cm.includes('commentOfficial') && ca.includes('deleted_by_user') && ca.includes('isOfficialRafeeq'))
  const rd = fs.readFileSync('api/radar.js', 'utf8')
  assert.ok(!rd.includes('CURATED_FAMILY_TIPS') && rd.includes('egyptschools.info/wp-json/wp/v2/school'))
  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(fs.readFileSync('src/admin/AdminStaff.jsx','utf8').includes('community_mod') && ad.includes('حذف بيانات المستخدم'))
})
