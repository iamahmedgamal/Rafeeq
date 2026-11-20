import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { evaluateInviteAttemptLimit, INVITE_MAX_ATTEMPTS, validateInviteRecord } from '../api/family.js'
import { classifyRadarSource } from '../api/radar.js'
import { reportDocId } from '../api/transit.js'
import { firstSurahInSvg, juzForPage, mushafSvgFallbackUrl, mushafSvgUrl, MUSHAF_CACHE_NAME, MUSHAF_CDN_REF, surahForPage } from '../src/utils/mushafCache.js'
import { WORSHIP_META } from '../src/data/worship.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('V12.2 Mushaf URL points at the real pinned commit and folder', () => {
  assert.equal(MUSHAF_CDN_REF, 'ae5786ab08597f8123575dec4e774f1eca195e0f')
  assert.ok(mushafSvgUrl(1).endsWith('/SVG%20V1.01/001.svg'))
  assert.ok(mushafSvgFallbackUrl(604).includes('raw.githubusercontent.com') && mushafSvgFallbackUrl(604).endsWith('/604.svg'))
  assert.equal(surahForPage(1), 1)
  assert.equal(surahForPage(2), 2)
  assert.equal(surahForPage(604), 114)
  assert.equal(juzForPage(1), 1)
  assert.equal(juzForPage(22), 2)
  assert.equal(juzForPage(604), 30)
  assert.equal(firstSurahInSvg('<g data-surah="36" data-aya="1">'), 36)
  assert.equal(firstSurahInSvg('<svg></svg>'), 0)
})

test('V12.2 sw.js keeps the same Mushaf cache name as the app', () => {
  const sw = read('public/sw.js')
  assert.ok(sw.includes(`const MUSHAF_CACHE = '${MUSHAF_CACHE_NAME}'`))
})

test('V12.2 radio has https primary and fallbacks', () => {
  assert.ok(WORSHIP_META.radioStream.startsWith('https://'))
  assert.ok(WORSHIP_META.radioFallbacks.length >= 2 && WORSHIP_META.radioFallbacks.every(u => u.startsWith('https://')))
})

test('V12.2 firestore.rules isProUser checks expiry and invites need expiresAt', () => {
  const r = read('firestore.rules')
  assert.match(r, /function subIsLive\(sub\)[\s\S]*sub\.expiresAt > request\.time/)
  assert.match(r, /function hasPro\(uid\)[\s\S]*subIsLive\(get/)
  assert.match(r, /match \/familyInvites\/\{code\}[^}]*allow create: if false;/)
})

test('V12.2 radar: unlisted .gov.eg is never verified', () => {
  const x = classifyRadarSource('https://some-random-office.gov.eg/news/1')
  assert.equal(x.isVerifiedSource, false)
  assert.equal(x.sourceType, 'third_party')
  assert.equal(x.workflowStage, 'needs_verification')
})

test('V12.2 family: invite without expiry is expired; guessing is rate limited', () => {
  const now = Date.now()
  assert.equal(validateInviteRecord({ familyId: 'f1' }, now).status, 410)
  assert.equal(validateInviteRecord({ familyId: 'f1', expiresAt: 'garbage' }, now).status, 410)
  assert.equal(validateInviteRecord({ familyId: 'f1', expiresAt: new Date(now + 60000).toISOString() }, now).ok, true)
  assert.equal(evaluateInviteAttemptLimit(null, now).allowed, true)
  assert.equal(evaluateInviteAttemptLimit({ windowStart: now - 1000, count: INVITE_MAX_ATTEMPTS }, now).allowed, false)
  assert.equal(evaluateInviteAttemptLimit({ windowStart: now - 3600000, count: INVITE_MAX_ATTEMPTS }, now).allowed, true)
})

test('V12.2 transit: one report per user per route version', () => {
  assert.equal(reportDocId('r1', 2, 'u9'), 'rep_r1_v2_u9')
  assert.equal(reportDocId('r1', 2, 'u9'), reportDocId('r1', 2, 'u9'))
  const t = read('api/transit.js')
  assert.ok(!t.includes('rep_${routeId}_${user.uid}_${now}'))
  assert.ok(t.includes("code: 'already_reported'"))
})

test('V12.2 Google sign-in is primary and uses the Capacitor plugin natively', () => {
  const app = read('src/App.jsx')
  assert.ok(app.includes('المتابعة بجوجل'))
  assert.ok(!app.includes('signInWithPopup'))
  const g = read('src/utils/googleAuth.js')
  assert.ok(g.includes('@capacitor-firebase/authentication') && g.includes('signInWithPopup'))
  assert.ok(read('capacitor.config.json').includes('FirebaseAuthentication'))
})
