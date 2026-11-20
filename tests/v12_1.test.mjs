import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cleanInviteCode, validateInviteRecord } from '../api/family.js'
import { ALLOWED_REPORT_REASONS, computeNextRouteStatus } from '../api/transit.js'
import { cleanCode, evaluatePromoRateLimit, HOURLY_MAX_ATTEMPTS, RATE_WINDOW_MS } from '../api/promo.js'
import { classifyRadarSource, VERIFIED_SOURCES } from '../api/radar.js'
import { isValidMushafSvg, MUSHAF_CACHE_NAME, MUSHAF_CDN_REF, mushafSvgUrl } from '../src/utils/mushafCache.js'
import { runAllDataValidations } from '../src/utils/dataValidation.js'
import { PLACES_BY_SERVICE, PUBLIC_HOSPITALS_AND_STATIONS } from '../src/data/places.js'
import { SCHOOL_PORTALS, SCHOOLS } from '../src/data/schools.js'
import { BUILTIN, EMERGENCY } from '../src/data/services.js'
import { BRT_ROUTE, LRT_AND_MONORAIL, METRO_STATIONS, TRAIN_STATIONS, TRAINS, TRANSIT_SOURCES } from '../src/data/transit.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

test('V12.1 firestore.rules hardens families, familyInvites, transitRoutes, and rateLimits', () => {
  const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8')
  assert.match(rules, /match \/rateLimits\/\{id\}\s*\{\s*allow read, write: if false;/)
  assert.match(rules, /match \/familyInvites\/\{code\}[\s\S]*allow update, delete: if false;/)
  const routes=rules.slice(rules.indexOf('match /transitRoutes/'),rules.indexOf('match /transitVotes/'))
  assert.match(routes, /allow update: if false;/)
  assert.match(routes, /allow delete: if can\('catalog'\);/)
  assert.match(rules, /match \/transitVotes\/\{vid\}[\s\S]*allow write: if false;/)
  assert.match(rules, /match \/families\/\{fid\}[^}]*allow create: if false;/)
})

test('V12.1 api/family.js invite validation enforces expiry, revocation, and single-use', () => {
  const now = Date.UTC(2026, 10, 15, 12, 0, 0)
  assert.equal(cleanInviteCode(' ab-12_cd '), 'AB12CD')
  assert.equal(validateInviteRecord(null, now).status, 404)
  assert.equal(validateInviteRecord({ revoked: true, familyId: 'f1' }, now).status, 400)
  assert.equal(validateInviteRecord({ used: true, familyId: 'f1' }, now).status, 409)
  assert.equal(validateInviteRecord({ used: false, familyId: 'f1', expiresAt: new Date(now - 1000).toISOString() }, now).status, 410)
  assert.equal(validateInviteRecord({ used: false, revoked: false, familyId: 'f1', expiresAt: new Date(now + 60000).toISOString() }, now).ok, true)
})

test('V12.1 api/transit.js status transitions and report reasons are deterministic', () => {
  assert.equal(computeNextRouteStatus('unconfirmed', 2, 0), 'unconfirmed')
  assert.equal(computeNextRouteStatus('unconfirmed', 3, 0), 'community_confirmed')
  assert.equal(computeNextRouteStatus('community_confirmed', 4, 2), 'needs_review')
  assert.equal(computeNextRouteStatus('verified', 0, 5), 'verified')
  assert.equal(computeNextRouteStatus('rejected', 10, 0), 'rejected')
  assert.equal(ALLOWED_REPORT_REASONS.has('fare_change'), true)
  assert.equal(ALLOWED_REPORT_REASONS.has('arbitrary_reason'), false)
})

test('V12.1 api/promo.js persistent rate-limit logic enforces cooldown and hourly cap', () => {
  const now = 1_700_000_000_000
  assert.equal(cleanCode(' r fq-2026! '), 'RFQ-2026')
  const first = evaluatePromoRateLimit(null, now)
  assert.equal(first.allowed, true)
  assert.equal(first.nextCount, 1)

  const tooFast = evaluatePromoRateLimit({ lastAttemptMs: now - 2000, windowStart: now - 2000, count: 1 }, now)
  assert.equal(tooFast.allowed, false)
  assert.equal(tooFast.reason, 'cooldown')

  const capped = evaluatePromoRateLimit({ lastAttemptMs: now - RATE_WINDOW_MS - 1000, windowStart: now - 60000, count: HOURLY_MAX_ATTEMPTS }, now)
  assert.equal(capped.allowed, false)
  assert.equal(capped.reason, 'hourly_cap')

  const resetWindow = evaluatePromoRateLimit({ lastAttemptMs: now - RATE_WINDOW_MS - 1000, windowStart: now - 3700000, count: HOURLY_MAX_ATTEMPTS }, now)
  assert.equal(resetWindow.allowed, true)
  assert.equal(resetWindow.nextCount, 1)
})

test('V12.1 api/radar.js classifies strictly by verified domain registry', () => {
  assert.ok(VERIFIED_SOURCES.length >= 5)
  const official = classifyRadarSource('https://digital.gov.eg/services/123')
  assert.equal(official.sourceType, 'official')
  assert.equal(official.confidence, 'high')
  assert.equal(official.isVerifiedSource, true)

  const fakeTitleThirdParty = classifyRadarSource('https://example-news-blog.com/cabinet-gov-eg-news')
  assert.equal(fakeTitleThirdParty.sourceType, 'third_party')
  assert.equal(fakeTitleThirdParty.confidence, 'low')
  assert.equal(fakeTitleThirdParty.isVerifiedSource, false)
})

test('V12.1 mushafCache.js uses pinned CDN ref and strict SVG validation', () => {
  assert.notEqual(MUSHAF_CDN_REF, 'main')
  assert.match(MUSHAF_CACHE_NAME, /v12_1/)
  assert.match(mushafSvgUrl(1), new RegExp(`@${MUSHAF_CDN_REF}/SVG%20V1\\.01/001\\.svg$`))
  assert.equal(isValidMushafSvg('<svg>' + 'a'.repeat(450) + '</svg>'), true)
  assert.equal(isValidMushafSvg('<svg>short</svg>'), false)
  assert.equal(isValidMushafSvg('<html>not svg</html>'), false)
})

test('V12.1 dataValidation.js passes across all real Egypt datasets', () => {
  const report = runAllDataValidations({
    placesByService: PLACES_BY_SERVICE,
    publicStations: PUBLIC_HOSPITALS_AND_STATIONS,
    schools: SCHOOLS,
    portals: SCHOOL_PORTALS,
    builtinServices: BUILTIN,
    emergencyServices: EMERGENCY,
    transit: { METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES }
  })
  assert.deepEqual(report.places.errors, [])
  assert.deepEqual(report.schools.errors, [])
  assert.deepEqual(report.services.errors, [])
  assert.deepEqual(report.transit.errors, [])
  assert.equal(report.ok, true)
})
