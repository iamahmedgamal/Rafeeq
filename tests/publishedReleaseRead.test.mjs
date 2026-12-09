// The build number on the settings screen used to be the stored one only, so it could sit behind the published
// release for months without anyone noticing. The screen now reads the release route and says what it got.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readPublishedRelease } from '../src/utils/releases.js'

const okFetch = payload => async () => ({ ok: true, json: async () => payload })

test('the published build comes from the release route', async () => {
  const got = await readPublishedRelease(okFetch({ version: '2.10.56', build: 398, apkSha256: 'a'.repeat(64) }), 'https://example.test/release')
  assert.deepEqual({ build: got.build, version: got.version }, { build: 398, version: '2.10.56' })
})

test('a route that fails, throws or answers without a build is not a published build', async () => {
  assert.equal(await readPublishedRelease(async () => ({ ok: false }), 'https://example.test/r'), null)
  assert.equal(await readPublishedRelease(async () => { throw new Error('offline') }, 'https://example.test/r'), null)
  assert.equal(await readPublishedRelease(okFetch({ build: 0 }), 'https://example.test/r'), null)
  assert.equal(await readPublishedRelease(okFetch({ build: 'x' }), 'https://example.test/r'), null)
  assert.equal(await readPublishedRelease(null, 'https://example.test/r'), null)
})

test('the settings screen renders the published build and says when it was not read', () => {
  const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  assert.ok(admin.includes('readPublishedRelease()'), 'the settings screen does not read the release route')
  assert.ok(admin.includes('آخر بناء منشور (من release API)'), 'the published build is not shown')
  assert.ok(admin.includes('آخر بناء منشور: لسه ما اتقرأش'), 'an unread build is not named as unread')
})
