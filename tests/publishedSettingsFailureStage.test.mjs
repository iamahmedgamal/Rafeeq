import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'

// The publish catch used to answer every failure with the same 503, so a host that could not
// reach Google, a settings read that was refused and a broken commit all looked identical.
// These tests pin the stage the response now names.
process.env.FIREBASE_WEB_API_KEY = 'test-key'

const pem = () => generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })

function serviceAccount(name) {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
    project_id: 'rafeeq-22196',
    client_email: `probe-${name}@rafeeq-22196.iam.gserviceaccount.com`,
    private_key: pem()
  })
}

const { handlePublishedSettings } = await import('../server/_publishedSettings.js')

const OWNER = { users: [{ email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }] }

const ROW = { brand: 'Test Brand', company: 'Test Co', tier: 'owner-ruling', source: 'https://example.org/source', checkedAt: '2026-01-01' }
const DOC = { name: 'projects/rafeeq-22196/databases/(default)/documents/settings/brandReference', updateTime: '2026-01-01T00:00:00Z', fields: {} }

async function publish(fetchImpl, body = { kind: 'brandReference', value: { schemaVersion: 1, rows: [ROW] }, baseVersion: '' }) {
  const urls = []
  globalThis.fetch = async (url, opts) => { urls.push(String(url)); return fetchImpl(String(url), opts) }
  let out = null
  const res = { code: 0, status(c) { this.code = c; return this }, json(b) { out = { code: this.code, body: b }; return this } }
  await handlePublishedSettings({ headers: { authorization: 'Bearer test-token' }, body }, res)
  return { out, urls }
}

test('a refused settings read is reported as the read stage, not as a generic failure', async () => {
  serviceAccount('read')
  const { out } = await publish(url => {
    if (url.includes('identitytoolkit')) return { ok: true, json: async () => OWNER }
    if (url.includes('oauth2.googleapis.com')) return { ok: true, json: async () => ({ access_token: 'ya29.test' }) }
    if (url.includes('firestore.googleapis.com')) return { ok: false, status: 403, json: async () => ({ error: { code: 403 } }) }
    throw new Error('unexpected ' + url)
  })
  assert.equal(out.code, 503)
  assert.equal(out.body.stage, 'read')
  assert.match(out.body.error, /قراءة الإعدادات الحالية/)
})

test('a Google sign-in failure is reported as the token stage', async () => {
  serviceAccount('token')
  const { out } = await publish(url => {
    if (url.includes('identitytoolkit')) return { ok: true, json: async () => OWNER }
    if (url.includes('oauth2.googleapis.com')) return { ok: true, json: async () => ({ error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }) }
    throw new Error('unexpected ' + url)
  })
  assert.equal(out.code, 503)
  assert.equal(out.body.stage, 'token')
  assert.match(out.body.error, /الاتصال بـ Google/)
})

test('a refused commit keeps its own answer and does not turn into the generic 503', async () => {
  serviceAccount('commit')
  const { out, urls } = await publish(url => {
    if (url.includes('identitytoolkit')) return { ok: true, json: async () => OWNER }
    if (url.includes('oauth2.googleapis.com')) return { ok: true, json: async () => ({ access_token: 'ya29.test' }) }
    if (url.includes('firestore.googleapis.com') && url.includes(':commit')) return { ok: false, status: 409, json: async () => ({}) }
    if (url.includes('firestore.googleapis.com')) return { ok: true, json: async () => DOC }
    throw new Error('unexpected ' + url)
  })
  assert.ok(urls.some(u => u.includes('firestore.googleapis.com') && u.includes(':commit')), 'the commit was attempted')
  assert.equal(out.code, 409)
  assert.match(out.body.error, /النشر ما اتأكدش/)
})
