// 25 December 2026 (Ahmed): the dashboard read api.github.com straight from the browser. Unauthenticated that is 60
// requests an hour per IP, every visit spent two, and a night of pushes left the release card saying the data was not
// available. The list is read by our own function now, with the server's token when it has one, and the edge may keep
// the answer for ten minutes. These tests pin the three answers - the list, the copy, and the refusal - so the card
// cannot go back to depending on a budget we do not control.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createGithubReleases, handleGithubReleases, trimReleases } from '../server/_githubReleases.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const LIST = [
  { tag_name: 'v2.12.0', name: 'v2.12.0', draft: false, prerelease: false, published_at: '2026-12-24T22:00:00Z', assets: [{ name: 'rafeeq.apk', size: 17099229, state: 'uploaded', digest: 'sha256:abc', download_count: 249, browser_download_url: 'https://example.test/rafeeq.apk' }], body: 'notes', extra: 'dropped' },
  { tag_name: 'v2.11.1', draft: false, prerelease: false, published_at: '2026-12-01T10:00:00Z', assets: [] }
]

function fakeFetch(handler) {
  const calls = []
  const fetcher = async (url, options) => {
    calls.push({ url, options })
    return handler(url, options)
  }
  fetcher.calls = calls
  return fetcher
}
const ok = list => ({ ok: true, status: 200, json: async () => list })

test('the list is read once and trimmed to what the card uses', async () => {
  const fetcher = fakeFetch(() => ok(LIST))
  const fetchOnce = createGithubReleases({ fetcher, now: () => 1_000_000, token: () => 'tok' })
  const first = await fetchOnce()
  assert.equal(first.releases.length, 2)
  assert.equal(first.releases[0].tag_name, 'v2.12.0')
  assert.equal(first.releases[0].assets[0].download_count, 249)
  assert.equal(first.releases[0].extra, undefined, 'an unknown field is not forwarded')
  assert.equal(fetcher.calls.length, 1)
  assert.equal(fetcher.calls[0].options.headers.Authorization, 'Bearer tok', 'the server token is used when present')
})

test('a second read inside ten minutes does not call GitHub again', async () => {
  const fetcher = fakeFetch(() => ok(LIST))
  let clock = 1_000_000
  const fetchOnce = createGithubReleases({ fetcher, now: () => clock, token: () => '' })
  await fetchOnce()
  clock += 9 * 60 * 1000
  const second = await fetchOnce()
  assert.equal(second.cached, true)
  assert.equal(fetcher.calls.length, 1, 'the copy answered, GitHub was not called')
  assert.equal(fetcher.calls[0].options.headers.Authorization, undefined, 'no token, no header')
})

test('after ten minutes the list is read again', async () => {
  const fetcher = fakeFetch(() => ok(LIST))
  let clock = 1_000_000
  const fetchOnce = createGithubReleases({ fetcher, now: () => clock })
  await fetchOnce()
  clock += 10 * 60 * 1000 + 1
  const second = await fetchOnce()
  assert.equal(second.cached, false)
  assert.equal(fetcher.calls.length, 2)
})

test('a refused read answers with the copy it has, marked stale', async () => {
  let call = 0
  const fetcher = fakeFetch(() => (++call === 1 ? ok(LIST) : { ok: false, status: 403, json: async () => ({ message: 'API rate limit exceeded' }) }))
  let clock = 1_000_000
  const fetchOnce = createGithubReleases({ fetcher, now: () => clock })
  await fetchOnce()
  clock += 11 * 60 * 1000
  const second = await fetchOnce()
  assert.equal(second.stale, true)
  assert.equal(second.upstream, 403)
  assert.equal(second.releases.length, 2, 'a ten-minute-old list beats "not available"')
})

test('a refused read with no copy is a code, not a 500', async () => {
  const fetcher = fakeFetch(() => ({ ok: false, status: 403, json: async () => ({ message: 'API rate limit exceeded' }) }))
  const handler = handleGithubReleases(createGithubReleases({ fetcher, now: () => 1 }))
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(code) { this.code = code; return this }, json(body) { this.body = body; return this } }
  await handler({ method: 'GET' }, res)
  assert.equal(res.code, 503)
  assert.equal(res.body.code, 'github_releases_unavailable')
  assert.equal(res.body.upstream, 403)
  assert.equal(res.headers['Cache-Control'], 'no-store')
  assert.ok(!JSON.stringify(res.body).includes('rate limit'), 'GitHub words never reach the screen')
})

test('a good answer may be kept at the edge for ten minutes', async () => {
  const fetcher = fakeFetch(() => ok(LIST))
  const handler = handleGithubReleases(createGithubReleases({ fetcher, now: () => 1 }))
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(code) { this.code = code; return this }, json(body) { this.body = body; return this } }
  await handler({ method: 'GET' }, res)
  assert.equal(res.code, 200)
  assert.match(res.headers['Cache-Control'], /s-maxage=600/)
  assert.equal(res.body.releases.length, 2)
})

test('trimming a non-list is empty, not a crash', () => {
  assert.deepEqual(trimReleases(null), [])
  assert.deepEqual(trimReleases({ message: 'nope' }), [])
})

test('the dashboard reads the list from our function, not from GitHub', () => {
  for (const file of ['src/Admin.jsx', 'src/admin/AdminOverview.jsx']) {
    const src = read(file)
    assert.ok(!/fetch\(\s*['"`]https:\/\/api\.github\.com/.test(src), file + ' still fetches api.github.com')
    assert.match(src, /action=github_releases/, file + ' must read the proxied list')
  }
  const api = read('api/account.js')
  assert.match(api, /action === 'github_releases'/, 'the route exists')
})
