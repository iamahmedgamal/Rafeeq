// Two places where the person pressed something and the screen said nothing true.
//
// 1. The leaderboard visibility switch answered 200 whenever the request left the building: a refused commit threw
//    inside a .then(), the handler's catch turned it into a generic server error, and the switch stayed where the
//    person left it while the leaderboard kept showing (or hiding) their name.
// 2. The grant list behind a Pro-only avatar or frame answered '' when it could not be read, which the caller reads
//    as «no reward»: someone who spent points on that avatar is then told it needs a reward, and loses it.
//
// Both now answer with a sentence about what did not happen, and both are checked here against a refusing Firestore.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handleRewards, rewardTargetExpiry } from '../server/_rewards.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const withFetch = async (impl, run) => {
  const original = globalThis.fetch
  globalThis.fetch = impl
  try { return await run() } finally { globalThis.fetch = original }
}

function fakeRes () {
  const out = { status: 0, body: null }
  return {
    status (code) { out.status = code; return this },
    json (body) { out.body = body; return this },
    setHeader () {},
    out
  }
}

test('a refused visibility write answers 503 with a sentence, not 200 and not a server error', async () => {
  const res = fakeRes()
  await withFetch(
    async () => ({ ok: false, status: 409, json: async () => ({}) }),
    () => handleRewards({
      req: { body: { visible: true } }, res, action: 'points_visibility',
      user: { uid: 'u1' }, base: 'https://fs.test', root: 'projects/p/databases/(default)/documents',
      headers: {}, now: Date.now(), secret: 's'
    })
  )
  assert.equal(res.out.status, 503, 'the refusal is reported as a temporary failure, not a 200 and not a 500')
  assert.match(String(res.out.body?.error || ''), /ما اتحفظش/, 'and says the setting was not saved')
})

test('a visibility write that lands still answers 200', async () => {
  const res = fakeRes()
  await withFetch(
    async () => ({ ok: true, status: 200, json: async () => ({}) }),
    () => handleRewards({
      req: { body: { visible: false } }, res, action: 'points_visibility',
      user: { uid: 'u1' }, base: 'https://fs.test', root: 'projects/p/databases/(default)/documents',
      headers: {}, now: Date.now(), secret: 's'
    })
  )
  assert.equal(res.out.status, 200)
})

test('a grant list that cannot be read is not an empty list', async () => {
  await withFetch(
    async () => ({ ok: false, status: 503, json: async () => ({}) }),
    async () => {
      await assert.rejects(
        () => rewardTargetExpiry('https://fs.test', {}, 'u1', 'avatar', 'av_2', Date.now()),
        (error) => error.status === 503,
        'the caller must be able to tell a failed read from a person who owns nothing'
      )
    }
  )
})

test('the avatar and frame checks stop with a sentence when the grant list is unreadable', () => {
  const source = read('../api/community.js')
  const at = source.indexOf('const rewardUntil=async(')
  assert.notEqual(at, -1, 'both reward lookups go through one guarded read')
  const body = source.slice(at, source.indexOf('if(avatarId!==curProf.avatarId', at))
  assert.match(body, /catch\{return null\}/, 'a failed read becomes null, never an empty expiry')
  assert.match(body, /avatarRewardUntil===null\|\|frameRewardUntil===null/, 'and null stops the save')
  assert.match(body, /status\(503\)/, 'with a temporary failure the person can retry')
  assert.match(body, /مقدرناش نتأكد/, 'and a sentence that says what could not be confirmed')
})
