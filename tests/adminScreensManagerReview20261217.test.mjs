// Manager-eye pass over the dashboard screens (2026-12-17): the dangerous or misleading states a
// person running the panel would hit, pinned so they cannot quietly come back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = name => readFileSync(new URL(`../src/admin/${name}`, import.meta.url), 'utf8')

test('granting or revoking an owner asks first, and the root count is read, not typed', () => {
  const grants = src('AdminOwnerGrants.jsx')
  // 25 Dec 2026: the confirmation moved from window.confirm to the dashboard's own dialog (confirmAction), because
  // window.confirm's buttons come from the browser's language. The rule is the same: the widest door in the panel
  // asks first, and it still asks with the grant/revoke sentence.
  assert.match(grants, /confirmAction\(\{message: action==='owner_grant'/, 'owner grant/revoke has no confirmation')
  assert.doesNotMatch(grants, /التلاتة الأساسيين/, 'root-owner count is hardcoded in prose')
  assert.match(grants, /OWNER_EMAILS\.length/, 'root-owner count does not come from the list')
})

test('cancelling the discard prompt cancels the discard; acceptance confirms the points', () => {
  const suggestions = src('AdminSuggestions.jsx')
  assert.match(suggestions, /if \(reason === null\) return/, 'prompt cancel still discards the row')
  assert.match(suggestions, /decision === 'accepted' && !\(await confirmAction/, 'acceptance awards points with no confirmation')
  assert.match(suggestions, /discarded: 'bg-/, 'discarded rows render an undefined tone class')
})

test('missing dates are named, never a dash, and no empty parentheses print', () => {
  assert.doesNotMatch(src('AdminDeletionQueue.jsx'), /return '—'/, 'deletion queue still prints a dash for a missing date')
  assert.doesNotMatch(src('AdminUsers.jsx'), /return '—'/, 'users still print a dash for a missing date')
  assert.match(src('AdminDeletionQueue.jsx'), /namesFailed/, 'a failed name read is silent')
})

test('audio screen: restore asks, empty adds are disabled with a reason, hour 0 stays 0', () => {
  const audio = src('AdminAudio.jsx')
  assert.match(audio, /confirmAction\(\{message: at\('استعادة القوالب الافتراضية؟/, 'restoring templates wipes the draft silently')
  assert.match(audio, /disabled=\{!newTplTitle\.trim\(\)\|\|!newTplBody\.trim\(\)\}/, 'add-template is a silent dead button when empty')
  assert.match(audio, /disabled=\{!newDhikrText\.trim\(\)\}/, 'add-dhikr is a silent dead button when empty')
  assert.doesNotMatch(audio, /Number\(newTplHour\)\|\|8/, 'a midnight template silently becomes 08:00')
  assert.match(audio, /النصائح الذكية مقفولة دلوقتي/, 'status line claims tips are sent while they are off')
})

test('hijri watcher stop and manual revert ask first', () => {
  const hijri = src('AdminHijri.jsx')
  assert.match(hijri, /confirmAction\(\{message: at\('إيقاف الفحص الليلي؟/, 'stopping the nightly watcher needs no confirmation')
  assert.match(hijri, /confirmAction\(\{message: at\('الرجوع لبيان دار الإفتاء؟/, 'reverting a manual month needs no confirmation')
})

test('guide and coverage describe the screens as they are', () => {
  const guide = src('AdminGuide.jsx')
  assert.doesNotMatch(guide, /تقدر تنفّذه أو تلغيه قبل كده/, 'guide promises early deletion execution the screen refuses')
  assert.doesNotMatch(guide, /الأحذية النشطة/, 'guide says active shoes where the limits are medicine reminders')
  assert.doesNotMatch(src('AdminCoverage.jsx'), /أدلة العائلة/, 'coverage lists a family-guides screen that does not exist')
})

test('scheduled prayer-card presets respect readiness like the default picker', () => {
  assert.match(src('AdminPrayerCard.jsx'), /<option key=\{preset\.id\} value=\{preset\.id\} disabled=\{!preset\.ready\}/)
})

test('test notification refuses without a signed-in account; copy button reports back', () => {
  assert.match(src('AdminGrowth.jsx'), /if \(!auth\.currentUser\?\.uid\)/, 'test notification sends to an undefined uid')
  assert.match(src('AdminAI.jsx'), /await navigator\.clipboard\.writeText/, 'copy button fails silently')
})
