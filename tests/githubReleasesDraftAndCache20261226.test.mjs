import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trimReleases, createGithubReleases, handleGithubReleases } from '../server/_githubReleases.js'

// W07 from the independent review of 25 Dec 2026, in the two parts that were real:
//  - `trimReleases` carried `draft` through and the endpoint answers a public request with `s-maxage=600`, so an
//    unreleased draft (its notes, asset names, download links) sat in a cached public response.
//  - `createGithubReleases` was built inside the request handler, so the ten-minute copy it keeps in its closure was
//    thrown away on every call and only the CDN's s-maxage stood between the dashboard and GitHub's rate limit.

const LIST = [
  { tag_name: 'v9.0.0', name: 'not released yet', draft: true, body: 'internal notes', assets: [{ name: 'rafeeq.apk', browser_download_url: 'https://example/x.apk' }] },
  { tag_name: 'v2.12.0', name: 'Rafeeq 2.12.0 (build 493)', draft: false, published_at: '2026-12-26T08:00:00Z', assets: [{ name: 'rafeeq.apk', size: 17625074 }] }
]

test('a draft release never reaches the list this endpoint serves', () => {
  const out = trimReleases(LIST)
  assert.equal(out.length, 1, 'a draft was served on a public, cached endpoint')
  assert.equal(out[0].tag_name, 'v2.12.0')
  assert.equal('draft' in out[0], false, 'the field is gone as well, so nothing downstream can read a draft')
  assert.equal(JSON.stringify(out).includes('internal notes'), false, 'draft notes reached the response')
})

test('the reader keeps its copy for the ten minutes it promises', async () => {
  let calls = 0
  const read = createGithubReleases({
    fetcher: async () => { calls += 1; return { ok: true, status: 200, json: async () => LIST } },
    now: () => Date.parse('2026-12-26T08:00:00Z'),
    token: () => ''
  })
  const first = await read()
  const second = await read()
  assert.equal(calls, 1, 'the in-memory copy did not answer the second call')
  assert.equal(first.cached, false)
  assert.equal(second.cached, true)
  assert.equal(second.releases.length, 1, 'the cached answer carries no draft either')
})

test('the handler that serves it answers with the trimmed list', async () => {
  const read = createGithubReleases({
    fetcher: async () => ({ ok: true, status: 200, json: async () => LIST }),
    now: () => Date.parse('2026-12-26T08:00:00Z'),
    token: () => ''
  })
  const headers = {}
  const res = {
    setHeader: (k, v) => { headers[k] = v },
    status(code) { this.code = code; return this },
    json(body) { this.body = body; return this }
  }
  await handleGithubReleases(read)({ method: 'GET', headers: {} }, res)
  assert.equal(res.code, 200)
  assert.equal(res.body.releases.length, 1)
  assert.equal(JSON.stringify(res.body).includes('internal notes'), false)
})

// The wiring: the reader is built once per instance, outside the request. Inside the handler it kept nothing.
test('the reader is built outside the request handler', () => {
  const script = readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  const builtAt = script.indexOf('const githubReleases = createGithubReleases(')
  const handlerAt = script.indexOf('return async function handler(req, res)')
  assert.ok(builtAt > 0, 'the reader is not built at all')
  assert.ok(handlerAt > 0, 'the handler was not found')
  assert.ok(builtAt < handlerAt, 'the reader is built inside the handler, so its copy dies with the request')
  assert.equal(script.split('createGithubReleases(').length - 1, 1, 'the reader is built more than once')
})
