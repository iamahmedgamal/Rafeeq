import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8')
const admin = read('../src/Admin.jsx')
const transit = read('../src/AdminTransit.jsx')
const transitRecords = read('../src/admin/AdminTransitRecords.jsx')
const bundled = read('../src/admin/AdminBundledBusCorrection.jsx')

// Batches 27/28 shipped four dashboard screens and left their permission gates to be checked: «مراجعة البيانات»
// (AdminRadar), «المواصلات» (AdminTransit), the bundled-bus correction panel inside it, and «المساعد الذكي»
// (AdminAI). The rule this file locks: a screen's permission is decided once, in NAV, and the selected section is
// clamped to that list - so a section whose gate the role fails cannot stay open through history state, and the
// document readers behind it stay null.

test('each checked screen carries its gate in NAV', () => {
  // The label moved on 28 Dec 2026: Ahmed asked for names that say what the screen does («الأقسام مثلاً أو الفتح، مش
  // عارف إيه الكلام ده كله»), so the tab reads «بيانات محتاجة مراجعة». What this test is about is unchanged - radar is
  // in the content group and its gate is the services permission, not the label it is drawn with.
  assert.match(admin, /\['radar','بيانات محتاجة مراجعة','content',can\(s,'services'\)\]/)
  assert.match(admin, /\['transit','المواصلات','content',can\(s,'catalog'\)\]/)
  assert.match(admin, /\['ai','المساعد الذكي','control',can\(s,'ai'\)\|\|can\(s,'settings'\)\]/)
})

test('the render site repeats the same gate', () => {
  assert.match(admin, /\{tab==='radar'&&can\(s,'services'\)&&<AdminRadar canPublishTips=\{can\(s,'outbound'\)\}/)
  assert.match(admin, /\{tab==='transit'&&can\(s,'catalog'\)&&<AdminTransit /)
  assert.match(admin, /\{tab==='ai'&&\(can\(s,'ai'\)\|\|can\(s,'settings'\)\)&&<AdminAI /)
})

test('a selected section outside NAV falls back to the first entry', () => {
  assert.match(admin, /const curNav=NAV\.find\(n=>n\[0\]===selectedTab\)\|\|NAV\[0\]/)
  assert.match(admin, /const tab=curNav\[0\]/)
  // The raw selection is clamped as well: effects read `selectedTab`, not `tab`.
  assert.match(admin, /const navKeyList=NAV\.map\(\(\[key\]\)=>key\)\.join\('\|'\)/)
  assert.match(admin, /useEffect\(\(\)=>\{if\(!NAV\.some\(\(\[key\]\)=>key===selectedTab\)\)setTab\('home'\)\},\[selectedTab,navKeyList\]\)/)
})

test('the document readers behind those screens are permission-gated', () => {
  assert.match(admin, /const canReadUsers=can\(s,'outbound'\)\|\|can\(s,'tickets'\)/)
  // 24 Dec 2026: the payments tab reads paymentRequests, and firestore.rules gives those documents to the payments
  // permission only, so the screen asks the same question. The rule this test guards did not change - the payments tab
  // is permission-gated - only which permission it names (money path review, item 4).
  assert.match(admin, /const canReadPayments=can\(s,'payments'\)\n/)
  assert.match(admin, /const canReadAi=can\(s,'ai'\)\|\|can\(s,'settings'\)/)
  assert.match(admin, /users:canReadUsers\?/)
  assert.match(admin, /payments:canReadPayments\?/)
  assert.match(admin, /ai:canReadAi\?/)
})

test('the bundled bus correction panel is only mounted from the catalog-gated screen', () => {
  // AdminTransit is the only renderer of AdminTransitRecords, and it passes canEdit.
  assert.equal((admin.match(/<AdminTransit /g) || []).length, 1)
  assert.equal((transit.match(/<AdminTransitRecords /g) || []).length, 2)
  assert.equal((transit.match(/<AdminTransitRecords [^>]*canEdit/g) || []).length, 2)
  // The panel itself refuses the write while the parent says it is disabled: canEdit is the mount condition,
  // `disabled` is what the parent passes while a row is in review or a save is in flight.
  assert.match(bundled, /const save=async\(\)=>\{if\(busy\|\|!review\|\|blocked\|\|disabled\)return;/)
  assert.match(bundled, /confirmDisabled=\{busy\|\|blocked\|\|disabled\}/)
  assert.match(bundled, /<Button disabled=\{blocked\|\|disabled\|\|busy\}/)
})
