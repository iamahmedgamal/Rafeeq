import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// Dashboard review, 18 Dec 2026. On «نظرة عامة» the two install tiles sat side by side: the previous one printed
// its version and the published one printed a count with no build attached, so «41» could not be read against any
// release. Measured live on bundle index-BMgUHeim.js.
//
// 18 Dec 2026, 19:11 — Muse's decision, relayed by the owner: the version is deliberately NOT printed on the
// published-installs tile. This guard pins that decision in both directions: the published tile counts installs
// without repeating the build tag, and the version is still named where a person reads a build (the previous-build
// tile's foot prints `v2.10.55`, and the published version still comes from the release).
const overview = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const FOOT = 'من {installs} سجل مثبّت عليه التطبيق{share}'

test('the published-installs tile counts installs and leaves the version to the release', () => {
  assert.ok(!overview.includes('v{version} · من {installs}'), 'the published tile does not repeat the version')
  assert.ok(overview.includes(FOOT), 'the foot still names the installs it counts')
  assert.match(overview, /const latestFoot = headlineCounted != null/, 'the foot is still built for the published tile')
})

test('the version is still named where a build is read', () => {
  assert.match(overview, /prevRow\.v \? `v\$\{prevRow\.v\}`/, 'the previous-build tile prints its version')
  assert.match(overview, /const latestVersion = publishedRelease\?\.version \|\| versionCompare\?\.latestV/, 'the published version still comes from the release')
})

test('the installs sentence has an English entry', () => {
  assert.equal(ADMIN_EN[FOOT], 'Of {installs} records with the app installed{share}')
})
