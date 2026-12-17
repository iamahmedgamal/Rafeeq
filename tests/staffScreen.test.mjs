import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/admin/AdminStaff.jsx', import.meta.url), 'utf8')

// The list count used to carry its caveat in a `title` tooltip, which no phone shows, so «محمّل 8 حساب» read as the
// number of admins in the panel. The line now names what it counts and says whether the list is finished.
test('the staff count names its list and its state on the line itself', () => {
  assert.ok(!/title="50 حساب/.test(src), 'the invisible tooltip caveat is gone')
  assert.match(src, /at\('محمّل \{n\} حساب',\{n:rows\.length\}\)/, 'the count names what it counts')
  assert.match(src, /at\(paging\.more\?'فيه المزيد':'خلص'\)/, 'the line says whether the list is finished')
  assert.match(src, /lastReadText\(readAt,lang\)/, 'the count comes with when it was read')
})

// A label with a literal 50 in it is a lie waiting for the page constant to change.
test('the load-more label reads its size from the page constant', () => {
  assert.ok(!/تحميل 50 /.test(src), 'no hardcoded page size in the label')
  assert.match(src, /at\('تحميل \{n\} مشرف تالي',\{n:STAFF_PAGE\}\)/, 'the label interpolates STAFF_PAGE')
})

// Granting access is done by tapping ten checkboxes. Each row is the tap target and has to be thumb-sized.
test('every permission row is a 44 tap target on a phone', () => {
  assert.match(src, /className="flex min-h-11 items-center gap-2 text-xs sm:min-h-9"/, 'the permission row is 44 tall')
  assert.match(src, /type="checkbox" className="h-5 w-5 shrink-0"/, 'the box itself is big enough to hit')
})

// The confirm dialog is the last thing a person reads before changing someone's access. A JSON payload is developer
// output, not a review.
test('the confirm dialog reads as Arabic, not as a JSON record', () => {
  assert.ok(!/JSON\.stringify\(\{before:review/.test(src), 'the raw record is out of the dialog')
  assert.match(src, /function reviewSummary\(review,lang='ar'\)/, 'a readable summary builds the dialog body')
  assert.match(src, /at\('الدور: \{before\} ← \{after\}',\{before:at\(roleLabel\(before\.role\)\),after:at\(roleLabel\(after\.role\)\)\}\)/, 'the role change is named')
  assert.match(src, /at\('صلاحيات بتتفتح: \{perms\}',\{perms:opened\.map\(k=>at\(permLabel\(k\)\)\)\.join\('، '\)\}\)/, 'opened permissions are named')
  assert.match(src, /at\('صلاحيات بتتقفل: \{perms\}',\{perms:closed\.map\(k=>at\(permLabel\(k\)\)\)\.join\('، '\)\}\)/, 'closed permissions are named')
})

// One browser dialog in a panel where every other question is a proper modal reads as unfinished, and the browser
// one cannot say what is being discarded.
test('discarding a permission draft asks with the panel modal, not the browser dialog', () => {
  assert.ok(!/window\.confirm/.test(src), 'no browser confirm left on this screen')
  assert.match(src, /<ConfirmModal open=\{!!discard\} dir=\{adminDir\(lang\)\} lang=\{lang\} title=\{at\('تسييب مسودة الصلاحيات؟'\)\}/, 'the discard question is a ConfirmModal')
  assert.match(src, /cancelText=\{at\('رجّعني للمسودة'\)\}/, 'the safe answer is named')
  assert.match(src, /if\(!force&&dirty\)\{setDiscard\(\{value\}\);return\}/, 'a dirty draft asks before it is thrown away')
  assert.match(src, /onConfirm=\{\(\)=>\{const next=discard\?\.value;setDiscard\(null\);load\(next,true\)\}\}/, 'only the confirm continues the load')
})
