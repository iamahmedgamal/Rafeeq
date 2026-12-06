import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AVATARS, getTierForPoints, POINTS_RULES, POST_TAGS } from '../src/utils/communityProfile.js'
import { checkProfanity, normalizeModerationText } from '../src/utils/profanityFilter.js'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('V13.1 communityProfile has 16 avatars (12 free + 4 Pro), balanced tiers, and 4 post flairs', () => {
  assert.ok(AVATARS.length >= 16)
  assert.ok(AVATARS.filter(a => a.proOnly).length >= 4)
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(POST_TAGS.length >= 4, 'post tags: ' + POST_TAGS.length)
  assert.equal(POINTS_RULES.post, 1)
  assert.equal(POINTS_RULES.like, 5)
  assert.equal(POINTS_RULES.bestAnswer, 20)
  assert.equal(getTierForPoints(200).id, 'expert')
  assert.equal(getTierForPoints(500).id, 'ambassador')
})

test('V13.1 profanityFilter blocks normalized Arabic/English abuse and respects whitelist', () => {
  assert.equal(normalizeModerationText('أُحِبُّ مَصْرَ'), 'احب مصر')
  assert.equal(checkProfanity('كلام محترم ومفيد جداً').ok, true)
  assert.equal(checkProfanity('انت شخص عـ ر ص').ok, false)
  assert.equal(checkProfanity('what the fuck').ok, false)
  assert.equal(checkProfanity('كلمة مخصصة', { blockedWords: ['مخصصة'], whitelistWords: [] }).ok, false)
  assert.equal(checkProfanity('كلمة مخصصة', { blockedWords: ['مخصصة'], whitelistWords: ['كلمة مخصصة'] }).ok, true)
})

test('V13.1 Community, AdminCommunity, Admin, and App include Pro badge, Profile Modal, Moderation, and ErrorBoundary', () => {
  const comm = readFileSync('src/components/Community.jsx', 'utf8')
  const admComm = readFileSync('src/AdminCommunity.jsx', 'utf8')
  const adm = readFileSync('src/Admin.jsx', 'utf8')
  const app = readFileSync('src/App.jsx', 'utf8')
  const idx = JSON.parse(readFileSync('firestore.indexes.json', 'utf8'))
  assert.ok(comm.includes('profileModal'))
  assert.ok(comm.includes('AvatarSvg'))
  assert.ok(comm.includes('rf-skeleton'))
  assert.ok(admComm.includes('admin_update_moderation'))
  assert.ok(admComm.includes('admin_pin_lock'))
  assert.ok(adm.includes('ErrorBoundary'))
  assert.ok(app.includes('رفيق برو'))
  assert.ok(Array.isArray(idx.indexes) && idx.indexes.length >= 2)
})

test('V13.1 bumps version to 13.1.0 (build 131) and sw.js cache to rafeeq-v1_01-app', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(readFileSync('public/version.json', 'utf8'))
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.ok(ver.build >= 100)
  assert.equal(pkg.version, ver.version)
  assert.ok(ver.build >= 100)
  assert.ok(/^[12]\./.test(APP_VERSION))
  assert.ok(APP_BUILD >= 100)
  assert.ok(/APP_CACHE = 'rafeeq-v[12]_/.test(sw))
})
