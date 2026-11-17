import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('v1.4.0 merge: Admin.jsx includes custom Pro duration, points editor, moderation, direct inbox/push, schools tab, and proThemes control', () => {
  const admin = read('src/Admin.jsx');
  assert.match(admin, /u360Days/);
  assert.match(admin, /tab==='schools'/);
  assert.match(admin, /GraduationCap/);
  assert.match(admin, /onInspectUser=\{openUser360\}/);
  assert.match(admin, /proThemes/);
  assert.match(admin, /import \{APP_THEMES,/);
  assert.match(admin, /const openUser360=/);
});

test('v1.4.0 merge: AdminAudience.jsx includes authFlt quick filter pills using design tokens', () => {
  const audience = read('src/AdminAudience.jsx');
  assert.match(audience, /authFlt/);
  assert.match(audience, /مسجلين بجوجل/);
  assert.match(audience, /bg-brand/);
});

test('v1.4.0 merge: Community.jsx checks OWNER_EMAILS and supports reply-to-reply with @mention', () => {
  const community = read('src/components/Community.jsx');
  assert.match(community, /OWNER_EMAILS/);
  assert.match(community, /rc\.authorUsername/);
});

test('v1.4.0 merge: AdminCommunity.jsx opens User 360 on clicking author name', () => {
  const ac = read('src/AdminCommunity.jsx');
  assert.match(ac, /onInspectUser/);
  assert.match(ac, /onInspectUser\?\.\(p\.uid\)/);
});

test('v1.4.0 merge: api/promo.js syncs communityProfiles isPro on admin_extend', () => {
  const promo = read('api/promo.js');
  assert.match(promo, /communityProfiles/);
  assert.match(promo, /isPro:\s*toFsValue\(true\)/);
});

test('v1.4.0 merge: api/community.js notifies post/comment owner via inbox & push on like', () => {
  const capi = read('api/community.js');
  assert.match(capi, /community_like/);
  assert.match(capi, /إعجاب جديد من/);
});

test('v1.4.0 merge: App.jsx unifies profile card, supports remote proThemes, nextTrip, and guards vaccine due-soon threshold', () => {
  const app = read('src/App.jsx');
  assert.ok(!app.includes('اعرض الاتجاهات / أقرب مكتب ليك'));
  assert.match(app, /حسابك وبروفايلك/);
  assert.match(app, /remoteCfg\?\.proThemes/);
  assert.match(app, /nextTrip/);
  assert.match(app, /monthsLeft<=1/);
});

test('v1.4.0 merge: Family.jsx removes redundant on-device/children text and غير محدد label', () => {
  const fam = read('src/components/Family.jsx');
  assert.match(fam, /بيتك وأسرتك/);
  assert.ok(!fam.includes('بوابة الأسرة (على الجهاز فقط)'));
  assert.ok(!fam.includes("'غير محدد'"));
});

test('v1.4.0 merge: Transit.jsx renders MICROBUS_HUBS and clean non-clipped tab label', () => {
  const tr = read('src/components/Transit.jsx');
  assert.match(tr, /import \{[^}]*MICROBUS_HUBS[^}]*\} from '\.\.\/data\/transit'/);
  assert.match(tr, /مواقف وميكروباص/);
});

test('v1.4.0 merge: notificationPrefs.js uses real Adhan audio streams, local MP3s, and v2 channels', () => {
  const np = read('src/utils/notificationPrefs.js');
  assert.match(np, /streamUrl/);
  assert.match(np, /rafeeq_adhan_v2/);
  assert.ok(!np.includes("osc.type='triangle'"));
});

test('v1.4.0 merge: expanded datasets for government services, egyptschools.info schools, microbus hubs, trains, abroad, and parenting QA', () => {
  const svc = read('src/data/services.js');
  const sch = read('src/data/schools.js');
  const fam = read('src/data/family.js');
  const tr = read('src/data/transit.js');
  const ab = read('src/data/abroad.js');
  assert.match(svc, /traffic-fines/);
  assert.match(svc, /universal-health/);
  assert.match(sch, /egyptschools\.info/);
  assert.match(sch, /Cairo International School/);
  assert.match(tr, /MICROBUS_HUBS/);
  assert.match(tr, /تالجو الفاخر/);
  assert.match(ab, /تجديد جواز السفر من القنصلية بالخارج/);
  assert.match(fam, /id:'q18'/);
});
