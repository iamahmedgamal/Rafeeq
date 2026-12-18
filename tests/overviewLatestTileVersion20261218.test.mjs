import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// Dashboard review, 18 Dec 2026. On «نظرة عامة» the two install tiles sat side by side: the previous
// one printed its version («v2.10.55») and the published one printed a count with no build attached, so
// «41» could not be read against any release. Measured live on bundle index-BMgUHeim.js.
const overview = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const KEY = 'v{version} · من {installs} سجل مثبّت عليه التطبيق{share}'

test('the published-installs tile names the version it counts', () => {
  assert.match(overview, /const latestVersion = publishedRelease\?\.version \|\| versionCompare\?\.latestV/, 'the version comes from the same source as the other branches')
  assert.ok(overview.includes(KEY), 'the foot line carries the version')
  assert.match(overview, /version: latestVersion, installs: fmtNum\(headlineInstalls\)/, 'the version is passed to the sentence')
})

test('the new sentence has an English entry', () => {
  assert.equal(ADMIN_EN[KEY], 'v{version} · of {installs} records with the app installed{share}')
})
