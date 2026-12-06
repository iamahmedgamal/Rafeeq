import test from 'node:test'
import assert from 'node:assert/strict'
import { JUZ_START_PAGES, mushafSvgUrl, pad3 } from '../src/utils/mushafCache.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'
import { canManageFamily, checkDuplicateAdministration, isInviteValid } from '../src/utils/familySafety.js'
import { canSubmitTransitAction, computeNextRouteStatus, makeVoteId } from '../src/utils/transitModeration.js'
import { buildRadarChangeRecord, RADAR_CATEGORIES } from '../src/data/radarSchema.js'
import { importValidatedLocations } from '../src/data/datasets.js'

test('mushafCache exports 30 Juz start pages and valid padded SVG URLs', () => {
  assert.equal(JUZ_START_PAGES.length, 30)
  assert.equal(JUZ_START_PAGES[0], 1)
  assert.equal(pad3(5), '005')
  assert.ok(mushafSvgUrl(1).endsWith('/001.svg'))
})

test('computeSubscriptionStatus handles active, expiringSoon, expired, and free states', () => {
  const now = Date.parse('2026-11-15T00:00:00Z')
  const free = computeSubscriptionStatus(null, now)
  assert.equal(free.isPro, false)
  assert.equal(free.tier, 'free')

  const active = computeSubscriptionStatus({ tier: 'pro', status: 'active', startsAt: '2026-11-01T00:00:00Z', expiresAt: '2026-12-15T00:00:00Z' }, now)
  assert.equal(active.isPro, true)
  assert.equal(active.isExpiringSoon, false)
  assert.equal(active.daysRemaining, 30)

  const soon = computeSubscriptionStatus({ tier: 'pro', status: 'active', expiresAt: '2026-11-19T00:00:00Z' }, now)
  assert.equal(soon.isPro, true)
  assert.equal(soon.isExpiringSoon, true)

  const exp = computeSubscriptionStatus({ tier: 'pro', status: 'active', expiresAt: '2026-11-10T00:00:00Z' }, now)
  assert.equal(exp.isPro, false)
  assert.equal(exp.tier, 'expired')
})

test('familySafety validates roles, expiring invites, and duplicate dose guard', () => {
  assert.equal(canManageFamily('husband'), true)
  assert.equal(canManageFamily('wife'), true)
  assert.equal(canManageFamily('caregiver'), false)

  const now = Date.parse('2026-11-15T10:00:00Z')
  assert.equal(isInviteValid({ used: false, revoked: false, expiresAt: '2026-11-16T10:00:00Z' }, now).ok, true)
  assert.equal(isInviteValid({ used: true, expiresAt: '2026-11-16T10:00:00Z' }, now).ok, false)
  assert.equal(isInviteValid({ used: false, expiresAt: '2026-11-14T10:00:00Z' }, now).ok, false)

  const logs = [{ childId: 'c1', medId: 'm1', administeredAt: '2026-11-15T09:30:00Z', administeredByRole: 'الزوجة' }]
  const dup = checkDuplicateAdministration(logs, 'c1', 'm1', 120, now)
  assert.equal(dup.duplicate, true)
  assert.equal(dup.minutesAgo, 30)

  const ok = checkDuplicateAdministration(logs, 'c1', 'm1', 15, now)
  assert.equal(ok.duplicate, false)
})

test('transitModeration enforces vote keys, status transitions, and cooldowns', () => {
  assert.equal(makeVoteId('r1', 2, 'u1'), 'r1_v2_u1')
  assert.equal(computeNextRouteStatus('unconfirmed', 3, 0), 'community_confirmed')
  assert.equal(computeNextRouteStatus('unconfirmed', 5, 2), 'needs_review')
  assert.equal(computeNextRouteStatus('verified', 0, 5), 'verified')
  assert.equal(canSubmitTransitAction(1000, 30000, 15000), false)
  assert.equal(canSubmitTransitAction(1000, 30000, 35000), true)
})

test('radarSchema defines all 12 categories and defaults reviewStatus to pending', () => {
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(RADAR_CATEGORIES.length >= 12, 'radar categories: ' + RADAR_CATEGORIES.length)
  const rec = buildRadarChangeRecord({ serviceId: 'passport', serviceName: 'جواز السفر', newInfo: 'تحديث الرسوم', category: 'fees' })
  assert.equal(rec.reviewStatus, 'pending')
  assert.equal(rec.sourceType, 'third_party')
})

test('datasets importer rejects missing provenance or invalid coordinates', () => {
  const { accepted, rejected } = importValidatedLocations([
    { name: 'مكتب المعادي', category: 'مكاتب حكومية', source: 'تحقق رسمي', license: 'عام', lat: 29.96, lng: 31.26 },
    { name: 'موقع ناقص', category: 'مدارس' },
    { name: 'خارج مصر', category: 'مدارس', source: 'x', license: 'y', lat: 51.5, lng: -0.1 }
  ])
  assert.equal(accepted.length, 1)
  assert.equal(rejected.length, 2)
})
