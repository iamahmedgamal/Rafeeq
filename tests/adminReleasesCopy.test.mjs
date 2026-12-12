// The releases screen: a missing version is a state, not a dash, and the form's warnings are Arabic a person
// can read. Both were caught by walking the screen at phone width.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { releaseFormError } = await import('../src/admin/releaseMetrics.js')

test('a missing published version names its state instead of showing a dash', () => {
  const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /value=\{manifest \? `v\$\{manifest\.version\}` : '—'\}/, 'no dash stands in for the version')
  assert.match(source, /manifestState === 'loading' \? 'جاري'/, 'a read in flight says so, in one word')
  assert.match(source, /manifestState === 'not_requested' \? 'لسه'/, 'an unrun read says it has not run')
  assert.match(source, /: 'مش متاح'\}/, 'a failed read says it is unavailable')
})

test('the English notes field is labelled in Arabic', () => {
  const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  assert.ok(!source.includes("What's new (English)"), 'no English label on an Arabic screen')
  assert.match(source, /label="النص الإنجليزي اللي هيظهر في «الجديد في رفيق»"/, 'it says in Arabic that the content is English')
})

test('the release form warnings are Arabic with no Latin inside', () => {
  const bad = { latestVersion: 'x', latestBuild: '', apkUrl: '' }
  const message = releaseFormError(bad)
  assert.ok(message, 'a bad form has a message')
  assert.doesNotMatch(message, /[A-Za-z]/, 'no Latin letters in the warning')
  assert.match(message, /رقم إصدار/, 'it says what to fix')
  const latin = releaseFormError({ latestVersion: '2.1.0', latestBuild: 401, apkUrl: 'https://example.com/a.apk', minSupportedBuild: '', updateMode: 'optional', showWhatsNew: true, apkSha256: 'abc', releaseNotesAr: '', releaseNotesEn: '' })
  assert.doesNotMatch(String(latin), /[A-Za-z]/, 'the fingerprint warning is Arabic too')
})

test('a state word in a stat fits on one line, and a number keeps the big type', () => {
  const ui = readFileSync(new URL('../src/admin/ui.jsx', import.meta.url), 'utf8')
  // 2026-12-09: the clamp sizes were replaced by two fixed steps (30px numbers, 19px state words) that were measured
  // at 1440 and 390. The guarantee kept: a state word stays on one line, and a number keeps the big type.
  assert.ok(ui.includes('whitespace-nowrap text-[19px] leading-tight'), 'words get a size that fits the cell on one line')
  assert.ok(ui.includes("String(value ?? '')"), 'the value is classified before it is sized')
  assert.ok(ui.includes("'text-[30px] leading-none'"), 'numbers keep the big type')
})

test('the stat values are short state words, with the reason in the foot', () => {
  const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  assert.match(source, /manifestState === 'loading' \? 'جاري'/, 'a read in flight is one short word')
  assert.match(source, /manifestState === 'not_requested' \? 'لسه'/, 'an unrun read is one short word')
  assert.ok(!/\? 'مش مقروء'/.test(source), 'no long state word in a value slot')
})

test('the build number is Arabic everywhere a person reads it', () => {
  const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  // Import lines are module names, not copy a person reads, so they are excluded like the data identifiers below.
  const shown = source.split('\n').filter(line => !/^\s*import\b/.test(line)).filter(line => !/latestBuild|previewBuild|minSupportedBuild|previewCurrentBuild|APP_BUILD|EMPTY_RELEASE|knownBuilds|missingBuilds/.test(line))
  const latin = shown.filter(line => /Build/.test(line))
  assert.deepEqual(latin, [], 'no Latin «Build» left in displayed copy')
  assert.match(source, /label="أقل بناء مدعوم"/, 'the field label is Arabic')
})

test('the build sample is a sentence, not concatenated fields', () => {
  const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  assert.match(source, /سجلات البناء: \{sentence\}/, 'one line a person can read')
  assert.match(source, /\$\{fmtNum\(sample\.outdated \?\? 0\)\} من \$\{fmtNum\(sample\.count\)\} سجل محمّل/, 'the numbers are one sentence with the threshold')
  assert.match(source, /مفيش حد أدنى للبناء محدد في الإعدادات، فمفيش حاجة تتقارن/, 'and no threshold is its own sentence')
})
