import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
const buttons = (src.match(/<button\b/g) || []).length
// The floor pair may sit in any class order (min-h-11 … sm:min-h-9), so count the pair within one class string.
const floored = (src.match(/min-h-11[^"\n]*sm:min-h-9/g) || []).length

// This screen had 49 buttons and not one of them carried a height class: 26 to 32 pixels on a phone. Every button on
// it now states the floor.
test('every button on the community screen states a 44 floor', () => {
  assert.ok(buttons > 40, 'the buttons are still there')
  assert.ok(floored >= buttons, `every one of the ${buttons} buttons carries the floor, found ${floored}`)
})

// A number next to a tab name reads as a total. These are counts of what is loaded, and the line says so.
test('the tab strip shows server totals, each named as what it counts', () => {
  assert.match(src, /counts\?at\('البوستات \(\{count\} إجمالي\)',\{count:counts\.posts\}\)/, 'posts total')
  assert.match(src, /counts\?at\('البلاغات \(\{count\} مفتوح\)',\{count:counts\.openReports\}\)/, 'open reports')
  assert.match(src, /counts\?at\('الأعضاء \(\{count\} إجمالي\)',\{count:counts\.members\}\)/, 'members total')
  assert.match(src, /counts\?at\('الفلاتر والمحجوز \(\{count\} معلّق\)',\{count:counts\.pendingReviews\}\)/, 'pending reviews')
})

// The member-edit review printed each value through JSON.stringify, so the reviewer read quotes and nulls.
test('the member-edit review shows values, not JSON', () => {
  assert.match(src, /const valueText=\(v,at\)=>/, 'a readable value helper exists')
  assert.match(src, /\{valueText\(profileReview\.patch\.expected\[key\]\.value\?\?at\('غير مسجل'\),at\)\} ← \{valueText\(profileReview\.patch\.after\[key\],at\)\}/, 'both sides of the change go through it')
})

// Arabic dialogs were printing raw English record values.
test('no raw English status in an Arabic dialog', () => {
  assert.match(src, /at\('الحالة المقروءة:'\)\} \{codeLabel\(COMMUNITY_STATUS_LABELS,controlReview\.post\.status,at\)\}/, 'post status is named in Arabic')
  assert.match(src, /at\('الهدف:'\)\} \{\(\{post:at\('منشور'\),comment:at\('تعليق'\)\}\)\[filterDecision\.review\.targetType\]/, 'target type is named in Arabic')
})

// Awarding points moves a member's balance for good. It asks in the panel's own dialog, names the member and the post,
// says what the award is for, and there is no browser confirm left anywhere on the screen.
test('the points award is a reviewed, named action', () => {
  assert.ok(!/window\.confirm\('اعتماد المنشور كمساهمة مفيدة؟'\)/.test(src), 'the post award no longer asks in the browser')
  assert.ok(!/window\.confirm\('تأكيد إن البلاغ كشف معلومة غلط؟'\)/.test(src), 'the report award no longer asks in the browser')
  assert.match(src, /<ConfirmModal dir=\{adminDir\(lang\)\} open=\{!!reportAwardReview\} title=\{at\('اعتماد بلاغ صحيح'\)\}/, 'the report award is a ConfirmModal too')
  assert.match(src, /<ConfirmModal dir=\{adminDir\(lang\)\} open=\{!!awardReview\} title=\{at\('اعتماد مساهمة مفيدة'\)\}/, 'the award is a ConfirmModal')
  assert.match(src, /confirmText=\{at\('اعتمد المساهمة وامنح النقاط'\)\}/, 'the button says what it does')
  assert.match(src, /awardReview\.post\.authorName\|\|awardReview\.post\.uid/, 'the member is named')
  assert.match(src, /awardReview\.post\.title\|\|at\('بدون عنوان'\)/, 'the post is named')
  assert.match(src, /السبب المسجّل: مساهمة مفيدة في المجتمع/, 'the reason is stated')
  assert.match(src, /const commitAward=async\(\)=>\{[\s\S]{0,200}action:'points_post_award',reference:post\.id\}/, 'the confirm calls the award action once')
})

// Two sentences had run together: «عند اختياره.80 بلاغ».
test('the numbers explanation is not two sentences run together', () => {
  assert.ok(!/اختياره\.80/.test(src), 'the missing space is gone')
  assert.match(src, /اختياره\. والبلاغات: 80 بلاغ/, 'the sentence names what the 80 counts')
})

// Six places on this screen threw unsaved work away behind the browser's own dialog, which cannot say what is lost.
// Every one of them asks in the panel's dialog now, and the safe answer is the one focused.
test('no browser confirm is left, and every discard says what it loses', () => {
  assert.ok(!/window\.confirm/.test(src), 'no window.confirm anywhere on the screen')
  assert.match(src, /const \[discardAsk,setDiscardAsk\]=useState\(null\)/, 'one ask state')
  assert.match(src, /<ConfirmModal dir=\{adminDir\(lang\)\} open=\{!!discardAsk\}/, 'the ask is a ConfirmModal')
  assert.match(src, /cancelText=\{at\('رجّعني للمسودة'\)\}/, 'the safe answer is named and focused')
  for (const kind of ['lists', 'member', 'memberReload', 'dm']) {
    assert.ok(src.includes(`kind:'${kind}'`), `the ${kind} discard opens the ask`)
  }
  assert.match(src, /lists:at\('فيه مسودة قوائم مراجعة غير محفوظة/, 'the lists ask names the moderation lists')
  assert.match(src, /member:at\('التعديلات على ملف العضو ما اتحفظتش وهتضيع/, 'the member ask says the edits are lost')
  assert.match(src, /dm:at\('نص الرسالة اللي كتبته هيتشال/, 'the message ask says the text is lost')
})

// Closing a panel with Escape is the same discard as the cancel button, and it used to be a browser dialog too.
test('escape and the backdrop ask the same question as the cancel button', () => {
  assert.match(src, /useModal\(!!editUser,\(\)=>\{if\(profileSaving\|\|profileReview\)return;if\(!memberDraftKeys\(\)\.length\)\{setEditUser\(null\);return\}setDiscardAsk\(\{kind:'member'/, 'member editor close asks only when there is a draft')
  assert.match(src, /useModal\(!!dmTarget,\(\)=>\{if\(dmSaving\|\|dmReview\)return;/, 'message composer close asks')
})

// An admin who opens the member editor and changes nothing has nothing to lose, so closing it must not ask. The
// measure is the same patch the save path already trusts, not a second opinion about what counts as a change.
test('an untouched member editor closes without a question', () => {
  assert.match(src, /function memberDraftKeys\(\)\{/, 'the dirty measure exists')
  assert.match(src, /const after=\{\.\.\.profileForm\(editUser\),points,customTag:editUser\.customTag\?\.label\?editUser\.customTag:null\}/, 'it builds the same after the save path builds')
  assert.match(src, /return Object\.keys\(profilePatch\(editUser\.baseline,after,editUser\.profile\)\.after\)/, 'it measures with the save path\'s own patch')
  const silent = (src.match(/if\(!memberDraftKeys\(\)\.length\)\{setEditUser\(null\);return\}/g) || []).length
  assert.equal(silent, 2, 'escape/backdrop and the cancel button both close silently when nothing changed')
})

// This tab used to read eight lists on mount: 585 reads before it drew anything, every time it was opened. Opening it
// now reads four counts (about four reads) and each list is read when its own sub-tab is opened.
test('opening the community tab reads counts, not lists', () => {
  assert.ok(!/loadAll/.test(src), 'the eight-read open is gone')
  assert.match(src, /const loadCounts=async\(\)=>\{/, 'counts are read on their own')
  assert.match(src, /useEffect\(\(\) => \{ loadCounts\(\)\.then\(\(\)=>openSub\(\)\)/, 'mount reads counts, then the open sub-tab only')
  assert.match(src, /getCountFromServer\(collection\(db,'communityPosts'\)\)/, 'posts count')
  assert.match(src, /getCountFromServer\(query\(collection\(db,'communityReports'\),where\('status','==','open'\)\)\)/, 'open reports count')
  assert.match(src, /getCountFromServer\(collection\(db,'communityProfiles'\)\)/, 'members count')
  assert.match(src, /getCountFromServer\(query\(collection\(db,'communityModerationLogs'\),where\('status','==','pending'\)\)\)/, 'pending count')
  const mount = src.split('\n').find(l => l.includes('loadCounts().then'))
  assert.ok(mount && !/limit\(/.test(mount), 'the mount effect reads no list')
})

// Each list is read on demand, one page, and kept for five minutes so a tab switch does not pay again.
test('each list is read when its sub-tab opens and cached for five minutes', () => {
  assert.match(src, /const SUB_TTL=5\*60\*1000/, 'five minute cache')
  assert.match(src, /const subStale=k=>!loadedAt\[k\]\|\|Date\.now\(\)-loadedAt\[k\]>SUB_TTL/, 'staleness is per list')
  for (const [k, loader] of [['posts', 'resetPostScope'], ['reports', 'readReportsFirst'], ['users', 'readProfiles']]) {
    assert.ok(src.includes(`key==='${k}'&&(force||subStale('${k}'))`), `${k} reads only when stale`)
    assert.ok(src.includes(loader), `${k} has its own loader`)
  }
  // 26 Dec 2026, web supplement: the moderation lists sit behind their own permission now, so they are read only
  // when the actor may manage settings AND the five-minute cache is stale. The log still never reads eagerly.
  assert.ok(src.includes("key==='moderation'){if(canManageSettings)await readLists(force);if(force||subStale('moderation'))"), 'moderation reads its lists and its log only when stale')
  assert.match(src, /useEffect\(\(\) => \{ if\(sub&&sub!=='posts'\)openSub\(sub\) \}, \[sub\]\)/, 'switching sub-tab opens that list')
})

// The email column used to cost 150 user records on open. It now reads the accounts of the members on the page.
test('account records are read for the members on screen only', () => {
  assert.match(src, /const readAccounts=async rows=>\{/, 'a page-scoped account reader exists')
  assert.match(src, /where\(documentId\(\),'in',uids\.slice\(i,i\+30\)\)/, 'accounts are read in chunks of 30 ids')
  assert.match(src, /void readAccounts\(page\)/, 'the members page reads accounts for its own rows')
  assert.ok(!/getDocs\(query\(collection\(db, ?'users'\), ?limit\(150\)\)\)/.test(src), 'the eager 150-record read is gone')
  // 26 Dec 2026, web supplement: the same guarantee, one gate further - the editor reads its own account record only
  // when the actor may read accounts.
  assert.match(src, /\[snapshot,acct\]=await Promise\.all\(\[getDoc\(doc\(db,'communityProfiles',uid\)\),canReadAccounts\?getDoc\(doc\(db,'users',uid\)\):Promise\.resolve\(null\)\]/, 'the member editor reads its own account record')
})
