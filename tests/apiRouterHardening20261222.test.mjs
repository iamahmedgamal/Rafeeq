// The /api adapter is the only thing between the edge and twelve handlers, and three of its guarantees were assumed
// rather than checked (independent review, 22 Dec 2026):
//
// 1. The client's own IP headers were forwarded as if the edge had written them, so a caller could send a fresh
//    x-forwarded-for per request and step around any per-IP limit built on top of it.
// 2. A route name was looked up on a plain object, so /api/constructor found Object's constructor and answered 200.
// 3. The body cap was checked against a declared length, which a chunked upload never sends.
import assert from 'node:assert/strict'
import test from 'node:test'

import { MAX_BODY_CHARS, buildReq, onRequest } from '../functions/api/[[path]].js'

const url = new URL('https://rafeeq-eg.pages.dev/api/ip')

const request = ({ headers = {}, cf = null, method = 'GET', body = null } = {}) => ({
  method,
  url: url.toString(),
  cf: cf || undefined,
  headers: new Headers(headers),
  body,
  text: async () => (body ? 'x' : '')
})

test('on Cloudflare only cf-connecting-ip is trusted; the client cannot name its own address', async () => {
  const req = await buildReq(request({
    cf: { country: 'EG' },
    headers: {
      'cf-connecting-ip': '203.0.113.9',
      'x-forwarded-for': '198.51.100.7, 10.0.0.1',
      'x-real-ip': '198.51.100.7',
      'x-vercel-forwarded-for': '198.51.100.7'
    }
  }), url)
  assert.equal(req.headers['x-forwarded-for'], '203.0.113.9')
  assert.equal(req.headers['x-real-ip'], '203.0.113.9')
  assert.equal(req.headers['x-vercel-forwarded-for'], undefined, 'the Vercel-only header has no meaning here')
})

test('an edge request with no cf-connecting-ip forwards no address at all rather than the client\'s', async () => {
  const req = await buildReq(request({ cf: {}, headers: { 'x-forwarded-for': '198.51.100.7' } }), url)
  assert.equal(req.headers['x-forwarded-for'], undefined)
})

test('on a host that writes the headers itself (Vercel), they are left alone', async () => {
  const req = await buildReq(request({ headers: { 'x-forwarded-for': '198.51.100.7', 'x-real-ip': '198.51.100.7' } }), url)
  assert.equal(req.headers['x-forwarded-for'], '198.51.100.7')
})

test('a chunked body is cut off at the cap instead of being buffered first', async () => {
  let pulled = 0
  const chunk = new Uint8Array(64 * 1024)
  const body = {
    getReader: () => ({
      read: async () => { pulled++; return pulled > 40 ? { done: true, value: undefined } : { done: false, value: chunk } },
      cancel: async () => {}
    })
  }
  const req = {
    method: 'POST',
    url: url.toString(),
    headers: new Headers({ 'content-type': 'application/json' }),
    body,
    text: async () => { throw new Error('the whole body was read') }
  }
  await assert.rejects(() => buildReq(req, url), error => error.status === 413)
  assert.ok(pulled * chunk.byteLength <= MAX_BODY_CHARS + chunk.byteLength, 'the read stopped at the limit')
})

test('a route name that only exists on the prototype is a 404, not a handler', async () => {
  for (const name of ['constructor', 'hasOwnProperty', 'toString']) {
    const response = await onRequest({
      env: {},
      request: { url: 'https://rafeeq-eg.pages.dev/api/' + name, method: 'GET', headers: new Headers(), cf: {} }
    })
    assert.equal(response.status, 404, '/api/' + name + ' must not resolve to Object.' + name)
  }
})
