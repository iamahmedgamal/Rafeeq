// The owner's audit of the dashboard, 2026-12-12. Each test pins one number that read wrong on screen and the rule that
// keeps it right, so the next change to these screens has to argue with the reason, not just the string.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { apkDownloadsSince, isTestRelease, latestPublishedRelease } from '../src/admin/metricCounts.js'
import { auditActionLabel, AUDIT_ACTION_LABELS } from '../src/utils/auditLabels.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const overview = () => read('src/admin/AdminOverview.jsx')
const users = () => read('src/admin/AdminUsers.jsx')
const admin = () => read('src/Admin.jsx')

// The real release list on 2026-12-12, trimmed to tag/date/downloads. Eleven of the eighteen releases after the launch
// cutoff were our own test builds, and their 64 downloads made the home tile read 241 where 177 people installed.
const RELEASES = [
  ['v2.10.73-test433', true, '2026-12-10T13:58:14Z', 4],
  ['v2.10.73-test426', true, '2026-12-10T07:40:59Z', 21],
  ['v2.10.73-test425', true, '2026-12-10T04:40:33Z', 5],
  ['v2.10.56', false, '2026-12-06T16:08:10Z', 53],
  ['v2.10.55', false, '2026-12-05T16:48:00Z', 27],
  ['v2.10.54', false, '2026-12-03T19:32:54Z', 34],
  ['v2.10.53', false, '2026-12-03T10:30:41Z', 27],
  ['apk-2.10.71-build-422', true, '2026-12-09T06:54:30Z', 7],
  ['apk-2.10.71-build-418', true, '2026-12-09T04:18:25Z', 2],
  ['apk-2.10.69-build-416', true, '2026-12-08T21:55:01Z', 6],
  ['apk-2.10.68-build-415', true, '2026-12-08T21:24:49Z', 2],
  ['apk-2.10.67-build-414', true, '2026-12-08T20:56:00Z', 3],
  ['apk-2.10.66-build-413', true, '2026-12-08T18:11:07Z', 2],
  ['apk-2.10.65-build-412', true, '2026-12-08T17:25:08Z', 4],
  ['apk-2.10.64-build-411', true, '2026-12-08T16:55:41Z', 5],
  ['apk-2.10.61-build-408', true, '2026-12-08T13:24:41Z', 3],
  ['v2.10.51', false, '2026-12-03T00:19:41Z', 14],
  ['v2.10.50', false, '2026-12-02T17:11:06Z', 22]
].map(([tag, pre, at, n]) => ({ tag_name: tag, prerelease: pre, published_at: at, assets: [{ name: 'a.apk', download_count: n }] }))
const CUT = Date.parse('2026-12-02T17:11:06Z')

test('the downloads tile counts people installing the published app, not our test builds', () => {
  assert.equal(apkDownloadsSince(RELEASES, CUT), 177)
  // Every test build is recognised, whether it is flagged or only named like one.
  for (const [tag, pre] of [['v2.10.73-test433', true], ['apk-2.10.71-build-422', false], ['apk-2.10.69-build-416', false]]) {
    assert.equal(isTestRelease({ tag_name: tag, prerelease: pre }), true, tag)
  }
  // A published release stays published, and the version the app is compared against is still the newest of those.
  assert.equal(isTestRelease({ tag_name: 'v2.10.56', prerelease: false }), false)
  assert.equal(latestPublishedRelease(RELEASES).version, '2.10.56')
})

test('an unsorted bar list still shows a share of the total', () => {
  const ui = read('src/admin/ui.jsx')
  assert.ok(ui.includes('{format(r.value)}</b> · {sum ? Math.round((r.value / sum) * 100) : 0}%'), 'the label divides by the total, not by the largest row')
  // The bar WIDTH may still scale to the largest row; only the printed share changed.
  assert.equal(ui.includes("`${Math.round((r.value / max) * 100)}%`"), false, 'no printed share is a share of the largest row')
})

test('the chart names the window of its all-environment figure and adds the whole collection', () => {
  const src = overview()
  // The all-environment figure is since launch, and the sentence says so and names the whole collection next to it.
  assert.ok(src.includes('حدث مسجّل من كل البيئات — الرقم ده مش نضيف وفيه المتصفح والتجارب، وبيتعدّ من الإطلاق (2 ديسمبر)'))
  assert.ok(src.includes('كل الأحداث في القاعدة من أول يوم'))
  assert.ok(src.includes('fmtNum(d.st?.eventsAll ?? null, lang)'))
  // The count itself is a plain aggregation over the collection, next to the since-launch one.
  assert.ok(admin().includes("eventsAll:()=>cnt(query(col('events')))"))
  assert.ok(admin().includes('eventsAll:eventsAll.value'))
})

// src/utils/releases.js: decideUpdateUi takes remote.build from the release manifest first and cfg.latestBuild only as
// the fallback. The stored number is therefore not the gate, but it must not fall behind the published build.
test('the OTA fallback build warns when it is behind the published one, and the button targets the published build', () => {
  const src = admin()
  assert.ok(src.includes('data-testid="ota-fallback-behind"'))
  assert.ok(src.includes('Number(latestBuild)<Number(publishedRelease.build)'))
  assert.ok(src.includes('onClick={()=>setLatestBuild(String(publishedRelease.build))}'))
  assert.ok(src.includes('البوّابة اللي التطبيق بيقارن بيها هي بناء المنشور من release API'))
})

test('the users search says it searches what is loaded', () => {
  assert.ok(users().includes("placeholder={at('بحث في المحمّل: بالاسم أو البريد أو المعرّف')}"))
  assert.ok(users().includes("aria-label={at('بحث في السجلات المحمّلة')}"))
})

test('the provider filter shows the slice, the server total, and a way back to everything', () => {
  const src = users()
  assert.ok(src.includes('const providerServerCount = prov === \'google.com\''))
  // The count line keeps the states the old one had (an unread total says so, an unfinished load is named) and carries
  // the server's own count for this provider, so «8 من 1,238» is on the screen. 23 Dec 2026: each number now names the
  // source and scope it belongs to, and the share is marked as a share of the loaded rows, never of everyone.
  assert.ok(src.includes("من الصفوف المحمّلة ({loaded} صف): {rows}") && src.includes('rows:fmtNum(provRows)') && src.includes('loaded:fmtNum(rows.length)'))
  assert.ok(src.includes("' · إجمالي الحسابات على الخادم مش متاح دلوقتي'"))
  assert.ok(src.includes("' · لسه فيه صفحات مش محمّلة'"))
  assert.ok(src.includes("at(' · على الخادم: {n} حساب بالطريقة دي',{n:fmtNum(providerServerCount)})"))
  assert.ok(src.includes("at(' · {share}% من المحمّل'"))
  assert.ok(src.includes("onClick={() => setProv('all')}>{at(at('شوف الكل'))}</Button>"))
})

test('the nightly-check card says one thing about a check that never ran', () => {
  const hijri = read('src/admin/AdminHijri.jsx')
  // 18 Dec: Muse's v3 shortened the sentence to «الفحص الليلي مفعّل ولسه ما اشتغلش.»; the contradiction
  // the card used to print is still gone, which is the guarantee this test owns.
  assert.ok(hijri.includes('الفحص الليلي مفعّل — لسه ما اشتغلش ولا مرة، وهيروح لوحده في أول نافذة ليل.'), 'the card says the check is on and has not run yet')
  assert.equal(hijri.includes('لسه مفيش فحص مسجل'), false, 'the contradicting second half is gone')
})

test('an unlabelled audit action answers with its own id', () => {
  assert.equal(auditActionLabel('save_settings'), AUDIT_ACTION_LABELS.save_settings)
  assert.equal(auditActionLabel('some_new_action'), 'عملية غير معروفة: some_new_action')
  assert.equal(auditActionLabel(''), 'عملية غير معروفة')
})

test('the device card says its shares are a sample, inside the card', () => {
  const src = overview()
  assert.ok(src.includes("at('النسب على عينة {loaded} سجل محمّل من {total} — مش على كل السجلات.', { loaded: fmtNum(users.length), total: fmtNum(d.st?.usersTotal ?? null, lang) })"))
})
