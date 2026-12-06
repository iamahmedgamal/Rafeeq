import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { prayerLocation } from '../src/utils/prayerSchedule.js'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// The snapshot is cached for the day, so a user whose cache predates the qibla coordinate would see the card
// tomorrow rather than on the update. The prayers tab therefore passes the coordinate it has just computed for the
// times on that screen, and falls back to the snapshot only when it has nothing fresher.
test('a cached snapshot with no qibla tag still renders the card for a manual Cairo', () => {
  const location = prayerLocation('Cairo', { ok: false }, '', '')
  const cachedSnapshot = { city: 'Cairo', coordTag: '', locationIsGps: false, gov: 'القاهرة' } // no qiblaCoordTag
  const tag = location.qiblaCoordTag || cachedSnapshot.qiblaCoordTag || cachedSnapshot.coordTag || ''
  const s = qiblaCardState({ coordTag: tag })
  assert.equal(s.ok, true, 'the card renders on that render, not after the next daily refresh')
  assert.equal(s.bearing, 136)
  assert.ok(Math.abs(s.distanceKm - 1287) <= 3, `distance ${s.distanceKm}`)
  assert.equal(s.mode, 'no-heading')
})

test('the prayers tab prefers the freshly computed tag over the cached one', () => {
  const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes("coordTag={qiblaTag || prayers?.qiblaCoordTag || prayers?.coordTag || ''}"))
  assert.ok(src.includes('setQiblaTag(location.qiblaCoordTag||\'\')'), 'the tag comes from the location just computed')
})
