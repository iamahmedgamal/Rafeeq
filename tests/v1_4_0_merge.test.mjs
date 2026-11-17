import test from 'node:test';
import assert from 'node:assert/strict';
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
  assert.match(tr, /TransitMap/);
  assert.match(tr, /أقرب موقف ليا/);
  assert.match(map, /خريطة شبكة مترو القاهرة/);
});

test('v1.4.2: App.jsx removes duplicate Home shortcuts & filters bottom-tab items from Home grid', () => {
  const app = read('src/App.jsx');
  assert.match(app, /حسابك وبروفايلك/);
  assert.match(app, /\!\['services','worship','family'\]\.includes\(c\.id\)/);
  assert.ok(!app.includes('aria-label={lang===\'en\'?\'Shortcuts\':\'اختصارات\'}'));
});

test('v1.4.2: notificationPrefs.js handles ExactAlarm safely and uses real Adhan v2 channels', () => {
  const np = read('src/utils/notificationPrefs.js');
  assert.match(np, /checkExactNotificationSetting/);
  assert.match(np, /rafeeq_adhan_v2/);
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

test('v1.4.2: apiBase resolves APK /api/ calls to Vercel, needUname includes Avatar picker & backButton sign-out, and i18nContent translates services/emergency', () => {
  const apiBase = read('src/utils/apiBase.js');
  const app = read('src/App.jsx');
  const i18nC = read('src/utils/i18nContent.js');
  const commApi = read('api/community.js');
  assert.match(apiBase, /rafeeq-eg\.vercel\.app/);
  assert.match(app, /apiUrl\('\/api\/community'\)/);
  assert.match(app, /unameAvatar/);
  assert.match(app, /dismissNeedUname/);
  assert.match(i18nC, /EN_SERVICES/);
  assert.match(i18nC, /EN_EMERGENCY/);
  assert.match(i18nC, /pickLang/);
  assert.match(commApi, /Access-Control-Allow-Origin/);
});
