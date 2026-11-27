import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchPublicPage, isPublicV4, resolvePublicPage } from '../server/_publicPage.js'

test('private, loopback, link-local and metadata ranges are not public', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.9', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0']) assert.equal(isPublicV4(ip), false, ip)
  assert.equal(isPublicV4('8.8.8.8'), true)
})

test('loopback names and IPv6 literals are rejected before any fetch', async () => {
  for (const u of ['http://localhost/', 'http://foo.localhost/', 'http://[::1]/', 'http://intranet/', 'http://127.0.0.1/', 'http://2130706433/']) {
    await assert.rejects(() => resolvePublicPage(u, async () => ['8.8.8.8']), u)
  }
})

test('every redirect hop is re-validated: a hop to a private address is refused', async () => {
  const resolver = async host => (host === 'evil.example.com' ? ['10.0.0.5'] : ['8.8.8.8'])
  let calls = 0
  const reader = async ({ url }) => {
    calls++
    if (url.hostname === 'ok.example.com') return { status: 302, location: 'https://evil.example.com/x' }
    return { status: 200, text: 'secret' }
  }
  await assert.rejects(() => fetchPublicPage('https://ok.example.com/', { resolver, reader }), /not public/)
  assert.equal(calls, 1)
})

test('https to http downgrade on redirect is refused', async () => {
  const reader = async ({ url }) => (url.protocol === 'https:' ? { status: 301, location: 'http://ok.example.com/' } : { status: 200, text: 'x' })
  await assert.rejects(() => fetchPublicPage('https://ok.example.com/', { resolver: async () => ['8.8.8.8'], reader }), /Insecure/)
})
