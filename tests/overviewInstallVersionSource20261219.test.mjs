import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { versionFieldsForRecord, installedAppVersion } from '../src/utils/updater.js'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// 19 Dec 2026, owner's review of «نظرة عامة»: the tile said no install was on the latest published release while the
// version bars showed 513 records on v2.10.58 and 379 on «غير ذلك». The zero was measured — v2.11.1 was published the
// same afternoon — but the 513 were not installs of any release: 2.10.58 was never a tag and never a release in
// iamahmedgamal/Rafeeq-eg (checked against the releases API and `git ls-remote --tags`). It was the WEB BUNDLE's
// version between 6 and 13 December (commit 8e8601ad, reverted by 1efe14c6 "every number names the build that is
// actually installable"), and `installedAppVersion()` fell back to that constant whenever the native read failed, so a
// record on an installed app could name a version the device never ran. The two guards below pin the fix.

const updater = fs.readFileSync(new URL('../src/utils/updater.js', import.meta.url), 'utf8')
const firebase = fs.readFileSync(new URL('../src/firebase.js', import.meta.url), 'utf8')
const overview = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('a native install whose own version was not read records no version at all', () => {
  const bundle = { version: '2.10.58', build: 400, source: 'bundle' }
  assert.deepEqual(versionFieldsForRecord(bundle, true), {}, 'a native record must not borrow the bundle constant')
  assert.deepEqual(versionFieldsForRecord(bundle, false), { appVersion: '2.10.58', appBuild: 400 }, 'a browser session still records the bundle it loaded')
})

test('the version read from the device is what gets recorded', () => {
  const native = { version: '2.11.1', build: 458, source: 'native' }
  assert.deepEqual(versionFieldsForRecord(native, true), { appVersion: '2.11.1', appBuild: 458 })
  assert.deepEqual(versionFieldsForRecord(native, false), { appVersion: '2.11.1', appBuild: 458 })
  assert.deepEqual(versionFieldsForRecord(null, false), {})
  assert.deepEqual(versionFieldsForRecord({ version: '', build: 0, source: 'bundle' }, false), {})
})

test('the fallback is marked as the bundle, not as the installed app', () => {
  assert.match(updater, /return \{version:info\.version,build,source:'native'\}/, 'a successful native read is labelled native')
  assert.match(updater, /return \{version:APP_VERSION,build:APP_BUILD,source:'bundle'\}/, 'the constants are labelled as the bundle')
  assert.match(firebase, /versionFieldsForRecord\(installedApp,nativeApp\)/, 'the record goes through the guard')
  assert.ok(!firebase.includes('appVersion:installedApp.version'), 'no path writes the raw fallback into a record')
})

test('a zero on the published tile says when that release landed', () => {
  assert.match(overview, /const publishedOn = publishedRelease\?\.publishedAt/, 'the tile reads the publication time')
  assert.match(overview, /مفيش سجل مثبّت على آخر إصدار منشور\{published\}\{on\}/, 'the zero sentence carries the date')
  assert.equal(
    ADMIN_EN['مفيش سجل مثبّت على آخر إصدار منشور{published}{on} — من {installs} تثبيت فتح التطبيق{newest}'],
    'No record has the latest published release installed{published}{on} — of {installs} installs that opened the app{newest}'
  )
  assert.equal(ADMIN_EN[' · اتنشر {on}'], ' · published {on}')
})

test('the native read still answers when Capacitor is absent', async () => {
  const was = globalThis.window
  globalThis.window = {}
  try {
    const info = await installedAppVersion()
    assert.equal(info.source, 'bundle', 'a browser with no bridge is a bundle read')
    assert.match(String(info.version), /^\d+\.\d+\.\d+$/)
  } finally {
    globalThis.window = was
  }
})

// The card must not present a version no release published as a release name, and «the previous release» must be a
// release. Both are the owner's calls of 19 Dec 2026, relayed by main.
import { versionSplit, UNKNOWN_VERSION_LABEL } from '../src/admin/versionSplit.js'
import { ticketAppVersion } from '../src/utils/updater.js'

test('a version no release published is counted under one unknown row, not printed as a release', () => {
  const out = versionSplit(
    { withVer: 1000, versions: [{ v: '2.10.58', n: 513 }, { v: '2.10.56', n: 100 }, { v: '2.11.1', n: 7 }] },
    6,
    ['2.11.1', '2.10.56', '2.10.55', '2.10.54', '2.4.0']
  )
  assert.deepEqual(out.items[0], { label: UNKNOWN_VERSION_LABEL, value: 513 }, 'the biggest group is the unknown one')
  assert.ok(out.items.some(r => r.label === 'v2.10.56' && r.value === 100), 'a published version keeps its number')
  assert.ok(!out.items.some(r => r.label === 'v2.10.58'), 'the unpublished number never reaches the card')
  assert.equal(out.items.reduce((a, r) => a + r.value, 0), 1000, 'the parts still add up to the denominator')
})

test('a version older than the release list reaches keeps its own label', () => {
  const out = versionSplit({ withVer: 10, versions: [{ v: '2.0.1', n: 10 }] }, 6, ['2.4.0', '2.10.56', '2.11.1'])
  assert.deepEqual(out.items, [{ label: 'v2.0.1', value: 10 }])
})

test('the previous-release tile reads the release list, not the highest version in the data', () => {
  assert.match(overview, /publishedTags\.map\(String\)\.filter\(v => isVersionLabel\(v\) && latestV && cmp\(v, latestV\) < 0\)/, 'the previous release comes from the published tags')
  assert.match(overview, /n: \(rows\.find\(r => r\.v === publishedBelow\) \|\| \{\}\)\.n \?\? 0/, 'its count is the rows that carry it, zero when none do')
})

test('a ticket names the installed build, and nothing when it cannot be read', async () => {
  const was = globalThis.window
  globalThis.window = { Capacitor: { isNativePlatform: () => true, Plugins: { App: { getInfo: async () => ({ version: '2.11.1', build: '458' }) } } } }
  try {
    assert.equal(await ticketAppVersion(), 'v2.11.1 (Build 458)')
    globalThis.window.Capacitor.Plugins.App.getInfo = async () => { throw new Error('no bridge') }
    assert.equal(await ticketAppVersion(), '', 'a native ticket with no readable build says nothing rather than the web constant')
    globalThis.window.Capacitor.isNativePlatform = () => false
    assert.match(await ticketAppVersion(), /^v\d+\.\d+\.\d+ \(Build \d+\)$/, 'a browser ticket still names the site build it ran')
  } finally {
    globalThis.window = was
  }
})
