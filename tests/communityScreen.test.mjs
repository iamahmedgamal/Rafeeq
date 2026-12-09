import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
const buttons = (src.match(/<button\b/g) || []).length
const floored = (src.match(/min-h-11 sm:min-h-9/g) || []).length

// This screen had 49 buttons and not one of them carried a height class: 26 to 32 pixels on a phone. Every button on
// it now states the floor.
test('every button on the community screen states a 44 floor', () => {
  assert.ok(buttons > 40, 'the buttons are still there')
  assert.ok(floored >= buttons, `every one of the ${buttons} buttons carries the floor, found ${floored}`)
})

// A number next to a tab name reads as a total. These are counts of what is loaded, and the line says so.
test('the tab counts say they are what is loaded', () => {
  assert.match(src, /البوستات\$\{dataLoaded\?` \(\$\{posts\.length\} محمّل\)`/, 'posts')
  assert.match(src, /البلاغات\$\{dataLoaded\?` \(\$\{reports\.filter\(r => r\.status === 'open'\)\.length\} مفتوح محمّل\)`/, 'open reports')
  assert.match(src, /الأعضاء\$\{dataLoaded\?` \(\$\{profiles\.length\} محمّل\)`/, 'members')
  assert.match(src, /الفلاتر والمحجوز\$\{dataLoaded\?` \(\$\{modLogs\.length\} محمّل\)`/, 'moderation log')
})

// The member-edit review printed each value through JSON.stringify, so the reviewer read quotes and nulls.
test('the member-edit review shows values, not JSON', () => {
  assert.match(src, /const valueText=v=>/, 'a readable value helper exists')
  assert.match(src, /\{valueText\(profileReview\.patch\.expected\[key\]\.value\?\?'غير مسجل'\)\} ← \{valueText\(profileReview\.patch\.after\[key\]\)\}/, 'both sides of the change go through it')
})

// Arabic dialogs were printing raw English record values.
test('no raw English status in an Arabic dialog', () => {
  assert.match(src, /الحالة المقروءة: \{codeLabel\(COMMUNITY_STATUS_LABELS,controlReview\.post\.status\)\}/, 'post status is named in Arabic')
  assert.match(src, /الهدف: \{\(\{post:'منشور',comment:'تعليق'\}\)\[filterDecision\.review\.targetType\]/, 'target type is named in Arabic')
})

// Awarding points moves a member's balance for good. It asks in the panel's own dialog, names the member and the post,
// says what the award is for, and there is no browser confirm left anywhere on the screen.
test('the points award is a reviewed, named action', () => {
  assert.ok(!/window\.confirm\('اعتماد المنشور كمساهمة مفيدة؟'\)/.test(src), 'the post award no longer asks in the browser')
  assert.ok(!/window\.confirm\('تأكيد إن البلاغ كشف معلومة غلط؟'\)/.test(src), 'the report award no longer asks in the browser')
  assert.match(src, /<ConfirmModal open=\{!!reportAwardReview\} title="اعتماد بلاغ صحيح"/, 'the report award is a ConfirmModal too')
  assert.match(src, /<ConfirmModal open=\{!!awardReview\} title="اعتماد مساهمة مفيدة"/, 'the award is a ConfirmModal')
  assert.match(src, /confirmText="اعتمد المساهمة وامنح النقاط"/, 'the button says what it does')
  assert.match(src, /awardReview\.post\.authorName\|\|awardReview\.post\.uid/, 'the member is named')
  assert.match(src, /awardReview\.post\.title\|\|'بدون عنوان'/, 'the post is named')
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
  assert.match(src, /<ConfirmModal open=\{!!discardAsk\}/, 'the ask is a ConfirmModal')
  assert.match(src, /cancelText="رجّعني للمسودة"/, 'the safe answer is named and focused')
  for (const kind of ['lists', 'member', 'memberReload', 'dm']) {
    assert.ok(src.includes(`kind:'${kind}'`), `the ${kind} discard opens the ask`)
  }
  assert.match(src, /lists:'فيه مسودة قوائم مراجعة غير محفوظة/, 'the lists ask names the moderation lists')
  assert.match(src, /member:'التعديلات على ملف العضو ما اتحفظتش وهتضيع/, 'the member ask says the edits are lost')
  assert.match(src, /dm:'نص الرسالة اللي كتبته هيتشال/, 'the message ask says the text is lost')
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
