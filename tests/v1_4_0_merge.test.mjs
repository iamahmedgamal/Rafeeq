import test from 'node:test';
import assert from 'node:assert/strict'
import { UI_TEXT } from '../src/utils/uiText.js';
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('v1.4.2: Admin.jsx includes custom Pro duration, proThemes, metroLine4Enabled, and User 360 verify toggle', () => {
  const admin = read('src/Admin.jsx');
  assert.match(admin, /u360Days/);
  assert.match(admin, /tab==='schools'/);
  assert.match(admin, /onInspectUser=\{openUser360\}/);
  assert.match(admin, /proThemes/);
  assert.match(admin, /metroLine4Enabled/);
  assert.match(admin, /admin_verify/);
  assert.match(admin, /import \{APP_THEMES,/);
  assert.match(admin, /const openUser360=/);
});

test('v1.4.2: SubscriptionCard.jsx submits payment proofs via /api/promo with payerAccount and receiptData', () => {
  const sc = read('src/components/SubscriptionCard.jsx');
  const promo = read('api/promo.js');
  assert.match(sc, /submit_payment_proof/);
  assert.match(sc, /payerAccount/);
  assert.match(sc, /receiptData/);
  assert.ok(!sc.includes("setDoc(doc(db, 'paymentRequests'"));
  assert.match(promo, /submit_payment_proof/);
});

test('v1.4.2: AdminPromos.jsx renders payerAccount and receiptData thumbnail', () => {
  const ap = read('src/AdminPromos.jsx');
  assert.match(ap, /rq\.payerAccount/);
  assert.match(ap, /rq\.receiptData/);
});

test('v1.4.2: SectionTutorial.jsx uses createPortal to render cleanly in viewport', () => {
  const st = read('src/components/SectionTutorial.jsx');
  assert.match(st, /createPortal/);
});

test('v1.4.2: Community.jsx & api/community.js support verified badges, rafeeq_logo, official replies, and clean header', () => {
  const comm = read('src/components/Community.jsx');
  const capi = read('api/community.js');
  const av = read('src/components/AvatarSvg.jsx');
  assert.match(comm, /OWNER_EMAILS/);
  assert.match(comm, /authorVerified/);
  assert.match(comm, /الرد كـ رفيق الرسمي/);
  assert.match(capi, /admin_verify/);
  assert.match(capi, /rafeeq_logo/);
  assert.match(av, /rafeeq_logo/);
});

test('v1.4.2: Family.jsx supports extended family relations & custom relation input', () => {
  const fam = read('src/components/Family.jsx');
  assert.match(fam, /شخص بالغ/);
  assert.match(fam, /mCustomRel/);
  assert.ok(!fam.includes("'غير محدد'"));
});

test('v1.4.2: Transit.jsx & TransitMap.jsx provide interactive offline maps, smart nearest hub, and PUBLIC_BUSES', () => {
  const tr = read('src/components/Transit.jsx');
  const map = read('src/components/TransitMap.jsx');
  assert.match(tr, /import \{[^}]*MICROBUS_HUBS[^}]*PUBLIC_BUSES[^}]*\} from '\.\.\/data\/transit'/);
  assert.match(tr, /cairo-metro-map-2024\.jpg/);
  assert.match(tr, /أقرب موقف ليا/);
  assert.match(map, /خريطة شبكة مترو القاهرة/);
});

test('v1.4.2: App.jsx removes duplicate Home shortcuts & filters bottom-tab items from Home grid', () => {
  const app = read('src/App.jsx');
  assert.match(app, /حسابك وبروفايلك/);
  // The grid order below is the owner's decision of 7 Dec 2026, 11:27 (voice note): expenses and products
  // first, then the ask room, then bills and the daily card. The assertion follows that approval.
  assert.match(read('src/components/HomeHub.jsx'), /\['expenses','products','community','bills','cards','services','transit','worship','family','vault','schools','goals','emergency','abroad'\]/);
  assert.ok(!app.includes('aria-label={lang===\'en\'?\'Shortcuts\':\'اختصارات\'}'));
});

test('v1.4.2: notificationPrefs.js handles ExactAlarm safely and uses real Adhan v2 channels', () => {
  const np = read('src/utils/notificationPrefs.js');
  assert.match(np, /checkExactNotificationSetting/);
  assert.match(np, /rafeeq_prayer_voice_fajr_v4/);
});

test('v1.4.2: expanded datasets & priority-ordered EMERGENCY', () => {
  const svc = read('src/data/services.js');
  const sch = read('src/data/schools.js');
  const tr = read('src/data/transit.js');
  assert.match(svc, /power-bill-installment/);
  assert.ok(svc.indexOf("['النجدة','122'") < svc.indexOf("['التأمينات الاجتماعية','16217'"));
  assert.match(sch, /EDUCATION_GUIDE/);
  assert.match(tr, /PUBLIC_BUSES/);
  assert.match(tr, /mb_asyut/);
});

test('v1.4.2: apiBase resolves APK /api/ calls to the canonical site origin, needUname includes Avatar picker & backButton sign-out, and i18nContent translates services/emergency', () => {
  const apiBase = read('src/utils/apiBase.js');
  const app = read('src/App.jsx');
  const i18nC = read('src/utils/i18nContent.js');
  const commApi = read('api/community.js');
  assert.match(apiBase, /PROD_API_ORIGIN = SITE_ORIGIN/);
  assert.match(app, /apiUrl\('\/api\/community'\)/);
  assert.match(app, /unameAvatar/);
  assert.match(app, /dismissNeedUname/);
  assert.match(i18nC, /EN_SERVICES/);
  assert.match(i18nC, /EN_EMERGENCY/);
  assert.match(i18nC, /pickLang/);
  assert.match(commApi, /applyCors/);
});

test('v1.4.3: Full-screen Mushaf crop, Prayers-first + interval progress, Med doseHistory, Vault expiry reminders, Family Pro sync & In-App APK installer', () => {
  const mc = read('src/utils/mushafCache.js');
  const w = read('src/components/Worship.jsx');
  const wh = read('src/utils/worshipHelpers.js');
  const rem = read('src/utils/reminders.js');
  const np = read('src/utils/notificationPrefs.js');
  const fam = read('src/components/Family.jsx');
  const vault = read('src/components/Vault.jsx');
  const promoApi = read('api/promo.js');
  const adm = read('src/Admin.jsx');
  const up = read('src/utils/updater.js');
  assert.match(mc, /cropMushafSvg/);
  assert.match(w, /initialSub \|\| 'prayers'/);
  assert.match(wh, /getPrayerIntervalProgress/);
  assert.match(rem, /ensureFamilyChannels/);
  assert.match(np, /autoScheduleStartupReminders/);
  assert.match(fam, /doseHistory/);
  assert.match(fam, /تعديل بياناتي/);
  assert.match(vault, /vaultAlertDays/);
  assert.match(promoApi, /syncUserFamiliesPro/);
  assert.match(adm, /customAvatars/);
  assert.match(adm, /minUnameLen/);
  // 2026-12-11: the in-app APK installer is deleted, not gated. This line used to pin its presence; it now
  // pins its absence, so a re-installed install path fails here first.
  assert.doesNotMatch(up, /downloadAndInstallApk/);
});

test('v1.4.4: authStateReady persistence, Isalak transit calc/subs/timeline, Jojo family doses/labs/countdown, AI assistant & Play AAB build', () => {
  const fb = read('src/firebase.js');
  const tr = read('src/components/Transit.jsx');
  const tmap = read('src/components/TransitMap.jsx');
  const fam = read('src/components/Family.jsx');
  const aiApi = read('api/ai.js');
  const aiCmp = read('src/components/AiAssistant.jsx');
  const wf = read('.github/workflows/android-apk.yml');
  assert.match(fb, /authStateReady/);
  assert.match(tr, /METRO_SUBSCRIPTIONS/);
  assert.match(tr, /احسب تكلفة مشوارك/);
  assert.match(tmap, /onTouchMove/);
  assert.match(fam, /vacFilter/);
  assert.match(fam, /متابعة الجرعات اليومية/);
  assert.match(aiApi, /aiDailyFreeLimit/);
  assert.match(aiCmp, /tx\('ai-ask'\)/);
  assert.equal(UI_TEXT['ai-ask'], 'اسأل رفيق');
  assert.match(wf, /bundleRelease/);
});

test('v1.4.5: nested replyToUsername badge, remote transitData/extraEmergency JSON sync, expanded datasets & v1.4.5 version', () => {
  const comm = read('src/components/Community.jsx');
  const tr = read('src/components/Transit.jsx');
  const rules = read('firestore.rules');
  const svc = read('src/data/services.js');
  const trd = read('src/data/transit.js');
  assert.match(comm, /↩ رداً على @\{rc\.replyToUsername\}/);
  assert.match(comm, /replyTarget\?\.username/);
  assert.match(tr, /transitData/);
  assert.match(rules, /match \/transitData\//);
  assert.match(svc, /travel-movements-cert/);
  assert.match(trd, /mb_10th/);
});
