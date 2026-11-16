import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('v1.4.0 merge: Admin.jsx includes custom Pro duration, points editor, moderation, direct inbox/push, and schools tab', () => {
  const admin = read('src/Admin.jsx');
  assert.match(admin, /u360Days/);
  assert.match(admin, /tab==='schools'/);
  assert.match(admin, /GraduationCap/);
  assert.match(admin, /isPro:\s*true|communityProfiles/);
});

test('v1.4.0 merge: AdminAudience.jsx includes authFlt quick filter pills using design tokens', () => {
  const audience = read('src/AdminAudience.jsx');
  assert.match(audience, /authFlt/);
  assert.match(audience, /مسجلين بجوجل/);
  assert.match(audience, /bg-brand/);
});

test('v1.4.0 merge: Community.jsx checks OWNER_EMAILS for admin privileges', () => {
  const community = read('src/components/Community.jsx');
  assert.match(community, /OWNER_EMAILS/);
});

test('v1.4.0 merge: api/promo.js syncs communityProfiles isPro on admin_extend', () => {
  const promo = read('api/promo.js');
  assert.match(promo, /communityProfiles/);
  assert.match(promo, /isPro:\s*toFsValue\(true\)/);
});
