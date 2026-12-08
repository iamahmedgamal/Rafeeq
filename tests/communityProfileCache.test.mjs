import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COMMUNITY_PROFILE_CACHE_KEY, COMMUNITY_PROFILE_CACHE_TTL_MS,
  readCachedProfiles, writeCachedProfiles, __clearCommunityProfileCacheForTests
} from '../src/utils/communityProfileCache.js'

function fakeStorage() {
  const map = new Map()
  globalThis.localStorage = {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    clear: () => map.clear()
  }
  return map
}

test('a profile read once is served from the device instead of a second read', () => {
  fakeStorage(); __clearCommunityProfileCacheForTests()
  const now = 1_700_000_000_000
  writeCachedProfiles({ u1: { displayName: 'منى' }, u2: { displayName: 'طارق' } }, now)
  const cached = readCachedProfiles(['u1', 'u2', 'u3'], now + 60_000)
  assert.deepEqual(Object.keys(cached).sort(), ['u1', 'u2'])
  assert.equal(cached.u1.displayName, 'منى')
})

test('an expired entry is not served, so a changed name is picked up again', () => {
  fakeStorage(); __clearCommunityProfileCacheForTests()
  const now = 1_700_000_000_000
  writeCachedProfiles({ u1: { displayName: 'قديم' } }, now)
  assert.equal(readCachedProfiles(['u1'], now + COMMUNITY_PROFILE_CACHE_TTL_MS - 1).u1.displayName, 'قديم')
  assert.deepEqual(readCachedProfiles(['u1'], now + COMMUNITY_PROFILE_CACHE_TTL_MS + 1), {})
})

test('a timestamp from the future is refused rather than trusted forever', () => {
  fakeStorage(); __clearCommunityProfileCacheForTests()
  const now = 1_700_000_000_000
  localStorage.setItem(COMMUNITY_PROFILE_CACHE_KEY, JSON.stringify({ u1: { at: now + 10 * 60_000, data: { displayName: 'مستقبلي' } } }))
  assert.deepEqual(readCachedProfiles(['u1'], now), {})
})

test('junk on the device never reaches the screen', () => {
  fakeStorage(); __clearCommunityProfileCacheForTests()
  localStorage.setItem(COMMUNITY_PROFILE_CACHE_KEY, 'not json')
  assert.deepEqual(readCachedProfiles(['u1'], Date.now()), {})
  localStorage.setItem(COMMUNITY_PROFILE_CACHE_KEY, JSON.stringify({ u1: { at: Date.now(), data: 'x' }, u2: null }))
  assert.deepEqual(readCachedProfiles(['u1', 'u2'], Date.now()), {})
})

test('the cache stays bounded, dropping the oldest authors first', () => {
  const map = fakeStorage(); __clearCommunityProfileCacheForTests()
  const now = 1_700_000_000_000
  for (let i = 0; i < 210; i++) writeCachedProfiles({ ['uid' + i]: { displayName: 'n' + i } }, now + i)
  const stored = JSON.parse(map.get(COMMUNITY_PROFILE_CACHE_KEY))
  assert.equal(Object.keys(stored).length, 200)
  assert.equal(stored.uid0, undefined)
  assert.ok(stored.uid209)
})
