// 22 Dec 2026: the landing page read settings/app straight from Firestore in the browser on a cold visit, so a
// first-time visitor waited on a database round trip before the site's real copy replaced the built-in defaults.
// It now reads the same document through /api/account?action=site_settings, which the edge answers.
//
// What this pins: the endpoint serves only the fields the site reads (the document also holds admin settings), a
// missing document is an empty answer and not a 503, a real failure still is a 503, the response is edge-cacheable,
// the server's field list cannot drift from the one the page filters with, and the page no longer reaches Firestore
// for this document.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { handleSiteSettings, pickSiteSettings, SITE_SETTING_FIELDS, SITE_SETTINGS_CACHE_SECONDS } from '../server/_packs.js'
import { SITE_SETTING_FIELDS as PAGE_FIELDS } from '../src/site/settings.js'

const res = () => {
  const headers = {}
  const out = { statusCode: 200, body: undefined, headers }
  out.setHeader = (k, v) => { headers[k.toLowerCase()] = v; return out }
  out.status = c => { out.statusCode = c; return out }
  out.json = p => { out.body = p; return out }
  out.send = p => { out.body = p; return out }
  out.end = p => { if (p !== undefined) out.body = p; return out }
  return out
}
const req = () => ({ method: 'GET', query: { action: 'site_settings' }, headers: {} })
const body = r => (typeof r.body === 'string' ? JSON.parse(r.body) : r.body)

test('the server serves exactly the fields the page reads, so neither list can drift alone', () => {
  assert.deepEqual([...SITE_SETTING_FIELDS].sort(), [...PAGE_FIELDS].sort())
})

test('admin fields in the document never reach a visitor', () => {
  const settings = pickSiteSettings({
    landingTitle: 'رفيق', apkUrl: 'https://example.test/a.apk',
    adminPin: '1234', notifyToken: 'secret', serverKey: 'AAAA',
  })
  assert.deepEqual(Object.keys(settings).sort(), ['apkUrl', 'landingTitle'])
})

test('the endpoint answers from the document with an edge-cacheable response', async () => {
  const r = res()
  await handleSiteSettings(req(), r, { readDoc: async path => {
    assert.equal(path, 'settings/app')
    return { ok: true, status: 200, data: { landingTitle: 'رفيق', adminPin: '1234' } }
  } })
  assert.equal(r.statusCode, 200)
  assert.deepEqual(body(r), { schemaVersion: 1, settings: { landingTitle: 'رفيق' } })
  assert.match(r.headers['cache-control'], /public/)
  assert.match(r.headers['cache-control'], new RegExp(`s-maxage=${SITE_SETTINGS_CACHE_SECONDS}`))
})

test('a document that is not there yet is an empty answer, not an outage', async () => {
  const r = res()
  await handleSiteSettings(req(), r, { readDoc: async () => ({ ok: false, status: 404 }) })
  assert.equal(r.statusCode, 200)
  assert.deepEqual(body(r), { schemaVersion: 1, settings: {} })
})

test('a real read failure is a 503, and no document access at all is a 503', async () => {
  const failed = res()
  await handleSiteSettings(req(), failed, { readDoc: async () => ({ ok: false, status: 500 }) })
  assert.equal(failed.statusCode, 503)
  const thrown = res()
  await handleSiteSettings(req(), thrown, { readDoc: async () => { throw new Error('boom') } })
  assert.equal(thrown.statusCode, 503)
  const unwired = res()
  await handleSiteSettings(req(), unwired, {})
  assert.equal(unwired.statusCode, 503)
})

test('the landing page no longer reads this document from Firestore in the browser', () => {
  const page = fs.readFileSync('src/site/SiteLanding.jsx', 'utf8')
  assert.doesNotMatch(page, /getDoc\(doc\(db, 'settings', 'app'\)\)/, 'the browser still reads settings/app from Firestore')
  assert.match(page, /\/api\/account\?action=site_settings/, 'the page does not call the cached endpoint')
})
