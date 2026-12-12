// Two refusals on the releases form come from comparing the draft with the published release, not from what the
// person typed: a draft build the published release does not have, and a save made before the published release
// was read at all. The sentence for each lives in the form's own validation, in one place; the screen only says
// which refusal applies so it can put the action that settles it next to the sentence instead of a dead button.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { releaseSaveState, publishedOf, RELEASE_MODE_LABELS } from '../src/admin/releaseReadiness.js'
import { releaseFormError, releaseBuildMismatchText as releaseDraftLagText } from '../src/admin/releaseMetrics.js'

const published = { version: '3.4.0', build: 398, apkUrl: 'https://example.test/app.apk' }
const validForm = { latestVersion: '3.4.0', latestBuild: '400', apkUrl: 'https://example.test/app.apk', minSupportedBuild: '', updateMode: 'optional', showWhatsNew: true, apkSha256: '', releaseNotesAr: '', releaseNotesEn: '' }
const screen = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
const metrics = readFileSync(new URL('../src/admin/releaseMetrics.js', import.meta.url), 'utf8')

test('a save is refused while the published release was never read, and the draft build is not compared to a guess', () => {
  for (const manifestState of ['loading', 'offline', 'timeout', 'invalid', 'forbidden', 'not_requested']) {
    assert.equal(releaseSaveState({ settingsState: 'ready', manifestState, manifest: null, latestBuild: '400' }), 'published-unread', `${manifestState} refuses the save`)
  }
})

test('a manifest that answered without a usable build counts as unread, not as build zero', () => {
  for (const manifest of [{ build: 0 }, { build: 'x' }, { build: -1 }, { build: 1.5 }, {}]) {
    assert.equal(publishedOf(manifest), null)
    assert.equal(releaseSaveState({ settingsState: 'ready', manifestState: 'ready', manifest, latestBuild: '400' }), 'published-unread')
  }
})

test('a draft build that is not the published build is refused, and the same build is not', () => {
  assert.equal(releaseSaveState({ settingsState: 'ready', manifestState: 'ready', manifest: published, latestBuild: '400' }), 'build-mismatch')
  assert.equal(releaseSaveState({ settingsState: 'ready', manifestState: 'ready', manifest: published, latestBuild: '398' }), null)
  assert.equal(releaseSaveState({ settingsState: 'ready', manifestState: 'ready', manifest: published, latestBuild: 398 }), null)
})

test('an unread settings document, or an empty draft build, is left to the warnings that already own it', () => {
  assert.equal(releaseSaveState({ settingsState: 'offline', manifestState: 'ready', manifest: published, latestBuild: '400' }), null)
  for (const latestBuild of ['', '0', 'x', undefined]) {
    assert.equal(releaseSaveState({ settingsState: 'ready', manifestState: 'ready', manifest: published, latestBuild }), null)
  }
})

test('the sentences are the form validation\u2019s, and they name what is being compared', () => {
  const mismatch = releaseFormError(validForm, { state: 'ready', build: 398 })
  assert.match(mismatch, /بناء المسودة 400، والبناء المنشور 398/, 'both builds are named')
  const unread = releaseFormError(validForm, { state: 'offline', build: null })
  assert.match(unread, /لحد ما يتقرا الإصدار المنشور/, 'an unread published release says so')
  assert.match(unread, /مش هنقارن بناء المسودة بإصدار مش معروف/, 'and says why the save stops')
  for (const message of [mismatch, unread]) assert.doesNotMatch(message, /[A-Za-z]/, 'no Latin letters in the refusal')
  assert.equal(releaseFormError(validForm, { state: 'ready', build: 400 }), '', 'the same build is not a refusal')
  assert.equal(releaseFormError(validForm), '', 'a caller that compares nothing still validates the fields')
  // the field warnings now name their own field, so a bad build says «رقم بناء»; what this holds is that a field
  // warning still wins over the published-release refusal
  assert.match(releaseFormError({ ...validForm, latestBuild: '0' }, { state: 'ready', build: 0 }), /رقم بناء/, 'the field warning comes before the published-release refusal')
})

test('the screen keeps no sentence of its own and shows the refusal with the action that settles it', () => {
  assert.ok(metrics.includes('والبناء المنشور'), 'the refusal sentence lives in the form validation')
  assert.ok(!screen.includes('والبناء المنشور'), 'the screen does not carry a second copy of it')
  assert.ok(!screen.includes('مش هنقارن بناء المسودة'), 'nor of the unread one')
  // The banner is keyed on the state now, not on the refusal text: a stored draft that already lags the published
  // release is stated there (with the align action) while the form still saves, so the sentence is no longer what
  // renders it. What this line protects is unchanged: one place, with the action that settles it.
  assert.match(screen, /saveState === 'build-mismatch' && <div role="alert"/, 'the mismatch is rendered in one place')
  assert.match(screen, /onClick=\{syncFromManifest\}>استخدم أرقام الإصدار المنشور</, 'with the action that settles it')
  assert.match(screen, /saveState !== 'build-mismatch' && formError && <div role="alert"/, 'an unread release keeps its own banner')
  assert.match(screen, /setReloadRelease\(value => value \+ 1\)\}>إعادة قراءة إعدادات الإصدار</, 'and offers the read again')
  // The two banners cannot both render: the second is excluded by the same state the first requires.
  assert.match(screen, /settingsState === 'ready' && saveState === 'build-mismatch' && <div role="alert"/, 'the mismatch banner needs its own state')
  assert.match(screen, /settingsState === 'ready' && saveState && saveState !== 'build-mismatch' && formError && <div role="alert"/, 'and the other banner excludes that state')
  assert.match(screen, /disabled=\{[^}]*!!formError\}[^>]*><Save/, 'the save button cannot be pressed past a refusal')
  // The announce button is now stopped by the refusal and by the mismatch state as well, so the condition is no
  // longer the bare `!!formError`. What this line holds is that reaching people stays shut on both.
  assert.match(screen, /disabled=\{[^}]*!!formError[^}]*\}[^>]*><Megaphone/, 'and the announce button is stopped with it')
})

test('no count is printed for the build sample before the sample was read', () => {
  // the sample card is one line now, and the count only appears on the branch where the sample was read
  assert.match(screen, /sample\.state !== 'ready'\) sentence = `مش مقروءة \(\$\{sourceMessage\(sample\.state\)\}\)، فمفيش عدد\.`/, 'an unread sample says so and why, with no count')
  assert.ok(!/sample\.state !== 'ready' \? fmtNum/.test(screen), 'and it never counts from a list nobody fetched')
})

test('the published-release tile names its source once, in the line under it', () => {
  assert.match(screen, /label="آخر إصدار منشور"/, 'the label is Arabic with no parenthetical')
  assert.ok(!screen.includes('آخر إصدار منشور (GitHub)'), 'no Latin inside the label')
  assert.match(screen, /من إصدار GitHub الحالي/, 'the line under it still says where the release comes from')
})

test('the review dialog reads in Arabic: no raw mode id, no Latin build or hash label', () => {
  const dialog = screen.split('\n').find(row => row.includes('مراجعة إعدادات الإصدار'))
  assert.ok(dialog, 'the review dialog is on the screen')
  assert.match(dialog, /بناء \{releaseReview\?\.after\.latestBuild\}/, 'the build is named in Arabic')
  assert.doesNotMatch(dialog, /Build /, 'no Latin word for the build number')
  assert.match(dialog, /بصمة الملف: /, 'the fingerprint is named for what it is')
  assert.doesNotMatch(dialog, /SHA256/, 'no raw field name in the sentence')
  assert.match(dialog, /RELEASE_MODE_LABELS\[releaseReview\?\.after\.updateMode\]/, 'the update mode is the same word the form uses')
  assert.equal(RELEASE_MODE_LABELS.optional, 'اختياري')
  assert.equal(RELEASE_MODE_LABELS.mandatory, 'إجباري')
})

// Every field this form writes is read by a live surface, so there is no draft-only field to exempt while the draft
// build differs from the published one. Traced, not assumed: apkUrl is the marketing site's download button, the notes
// are the «الجديد في رفيق» text, and the rest decide who is told to update.
test('the fields the releases form writes are read live, so a mismatch refuses every field', () => {
  const siteSettings = readFileSync(new URL('../src/site/settings.js', import.meta.url), 'utf8')
  const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  const releases = readFileSync(new URL('../src/utils/releases.js', import.meta.url), 'utf8')
  assert.match(siteSettings, /apkUrl: \[config\.apkUrl, fallbackApk\]/, 'the site download link reads the saved apkUrl')
  assert.match(landing, /androidRelease\?\.apkUrl \|\| cfg\.apkUrl/, 'and the landing button falls back to it')
  assert.match(releases, /cfg\.releaseNotesEn : cfg\.releaseNotesAr/, 'the what-is-new sheet reads the saved notes')
  assert.match(releases, /cfg\.showWhatsNew === false/, 'and its switch')
  const baseline = { ...validForm, latestBuild: '385', updateMode: 'optional', minSupportedBuild: '', latestVersion: '3.4.0', showWhatsNew: false }
  const published398 = { state: 'ready', build: 398 }
  for (const patch of [{ releaseNotesAr: 'ملاحظات جديدة' }, { releaseNotesEn: 'notes' }, { apkUrl: 'https://example.test/other.apk' }, { updateMode: 'mandatory' }, { minSupportedBuild: '300' }, { latestVersion: '3.5.0' }, { showWhatsNew: true }]) {
    assert.match(releaseFormError({ ...baseline, ...patch }, published398), /بناء المسودة 385/, `still refused: ${Object.keys(patch)[0]}`)
  }
  assert.equal(releaseFormError(baseline, { state: 'ready', build: 385 }), '', 'the same build as the published release is not a refusal')
})

test('the notification stays shut while the draft build is not the published one', () => {
  // the announce button is the one action that reaches people, so the state has to gate it, not only the save
  assert.match(screen, /onClick=\{announce\} disabled=\{[^}]*saveState === 'build-mismatch'\}/)
  assert.match(screen, /onClick=\{save\} disabled=\{[^}]*!!formError\}/, 'and the save keeps its own refusal')
})
