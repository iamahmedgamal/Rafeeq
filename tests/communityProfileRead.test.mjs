import test from 'node:test'
import assert from 'node:assert/strict'
import { createCommunityProfileReader, COMMUNITY_PROFILE_TTL_MS } from '../src/utils/communityProfileRead.js'

const snapshot = name => ({ exists: () => true, data: () => ({ username: name }) })

test('the two callers on one auth event share a single read', async () => {
  let reads = 0
  const read = createCommunityProfileReader({ fetchDoc: async uid => { reads++; return snapshot('ahmed') }, now: () => 1000 })
  const [a, b] = await Promise.all([read('u1'), read('u1')])
  assert.equal(reads, 1)
  assert.equal(a.data().username, 'ahmed')
  assert.equal(b, a)
})

test('a second call inside the window costs nothing, and after it costs one read', async () => {
  let reads = 0
  let t = 1000
  const read = createCommunityProfileReader({ fetchDoc: async () => { reads++; return snapshot('x') }, now: () => t })
  await read('u1')
  t += COMMUNITY_PROFILE_TTL_MS - 1
  await read('u1')
  assert.equal(reads, 1)
  t += 1
  await read('u1')
  assert.equal(reads, 2)
})

test('different users are different reads', async () => {
  const seen = []
  const read = createCommunityProfileReader({ fetchDoc: async uid => { seen.push(uid); return snapshot(uid) }, now: () => 1000 })
  await Promise.all([read('u1'), read('u2')])
  assert.deepEqual(seen.sort(), ['u1', 'u2'])
})

test('a failed read is not remembered', async () => {
  let attempt = 0
  const read = createCommunityProfileReader({ fetchDoc: async () => { attempt++; if (attempt === 1) throw new Error('offline'); return snapshot('ok') }, now: () => 1000 })
  await assert.rejects(() => read('u1'))
  const second = await read('u1')
  assert.equal(attempt, 2)
  assert.equal(second.data().username, 'ok')
})

test('force bypasses the window', async () => {
  let reads = 0
  const read = createCommunityProfileReader({ fetchDoc: async () => { reads++; return snapshot('x') }, now: () => 1000 })
  await read('u1')
  await read('u1', { force: true })
  assert.equal(reads, 2)
})

test('invalidate drops one user or all of them', async () => {
  let reads = 0
  const read = createCommunityProfileReader({ fetchDoc: async () => { reads++; return snapshot('x') }, now: () => 1000 })
  await read('u1')
  await read('u2')
  assert.equal(reads, 2)
  read.invalidate('u1')
  await read('u1')
  assert.equal(reads, 3)
  read.invalidate()
  assert.equal(read.size(), 0)
})

test('an empty uid resolves to null without a read', async () => {
  let reads = 0
  const read = createCommunityProfileReader({ fetchDoc: async () => { reads++; return snapshot('x') }, now: () => 1000 })
  assert.equal(await read(''), null)
  assert.equal(await read(undefined), null)
  assert.equal(reads, 0)
})

test('a reader without a fetch function refuses to be built', () => {
  assert.throws(() => createCommunityProfileReader({}), /fetchDoc/)
})
