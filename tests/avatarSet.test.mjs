import test from 'node:test'
import assert from 'node:assert/strict'
import { AVATARS } from '../src/utils/communityProfile.js'
test('exactly 10 free avatars, with human variety (not only hijab)', () => {
  const free = AVATARS.filter(a => !a.proOnly && !a.vipOnly)
  assert.equal(free.length, 10)
  assert.ok(free.some(a => a.shape === 'h_hijab'))
  assert.ok(free.filter(a => a.gender === 'female' && a.shape !== 'h_hijab').length >= 2)
})
test('every avatar id is unique and VIP stays admin-only', () => {
  assert.equal(new Set(AVATARS.map(a => a.id)).size, AVATARS.length)
  assert.ok(AVATARS.filter(a => a.id.startsWith('av_vip_')).every(a => a.vipOnly))
})
