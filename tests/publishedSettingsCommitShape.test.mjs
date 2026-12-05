import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'

// What this proves: the commit a publish sends - the document path, the fields, and the precondition
// that stops a stale publish from overwriting a newer one.
// What it cannot prove: that Firestore accepted the write. A fake client only shows the request.
// The end-to-end check stays a read-back of settings/<kind> after a real publish.
process.env.FIREBASE_WEB_API_KEY = 'test-key'

const pem = () => generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
function serviceAccount(name) {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
    project_id: 'rafeeq-22196',
    client_email: `shape-${name}@rafeeq-22196.iam.gserviceaccount.com`,
    private_key: pem()
  })
}

const { handlePublishedSettings } = await import('../server/_publishedSettings.js')

const OWNER = { users: [{ email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }] }
const ROW = { brand: 'Test Brand', company: 'Test Co', tier: 'owner-ruling', source: 'https://example.org/source', checkedAt: '2026-01-01' }
const DOC = name => ({ name, updateTime: '2026-01-01T00:00:00Z', fields: { version: { stringValue: 'v-old' } } })
const ROOT = 'projects/rafeeq-22196/databases/(default)/documents'

async function publish({ current, baseVersion }) {
  const calls = []
  globalThis.fetch = async (url, opts) => {
    const href = String(url)
    let body = null
    if (opts?.body) { try { body = JSON.parse(opts.body) } catch { body = String(opts.body) } }
    calls.push({ href, body })
    if (href.includes('identitytoolkit')) return { ok: true, json: async () => OWNER }
    if (href.includes('oauth2.googleapis.com')) return { ok: true, json: async () => ({ access_token: 'ya29.test' }) }
    if (href.endsWith(':commit')) return { ok: true, status: 200, json: async () => ({}) }
    if (current) return { ok: true, status: 200, json: async () => current }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  let out = null
  const res = { code: 0, status(c) { this.code = c; return this }, json(b) { out = { code: this.code, body: b }; return this } }
  await handlePublishedSettings({
    headers: { authorization: 'Bearer test-token' },
    body: { kind: 'brandReference', value: { schemaVersion: 1, rows: [ROW] }, baseVersion }
  }, res)
  return { out, commit: calls.find(c => c.href.endsWith(':commit'))?.body, calls }
}

test('the commit writes the settings document, its version copy and the audit row, all conditional', async () => {
  serviceAccount('existing')
  const { out, commit } = await publish({ current: DOC(`${ROOT}/settings/brandReference`), baseVersion: 'v-old' })
  assert.equal(out.code, 200)
  const id = out.body.version
  assert.match(id, /^[0-9a-f-]{36}$/)
  assert.equal(commit.writes.length, 3)

  const [settings, versionDoc, audit] = commit.writes
  assert.equal(settings.update.name, `${ROOT}/settings/brandReference`)
  assert.deepEqual(settings.currentDocument, { updateTime: '2026-01-01T00:00:00Z' }, 'a stale publish must not clobber a newer document')
  assert.equal(settings.update.fields.version.stringValue, id)
  assert.equal(settings.update.fields.rows.arrayValue.values.length, 1)
  assert.ok(settings.update.fields.publishedAt.stringValue, 'the public document carries publishedAt')
  assert.ok(settings.updateMask.fieldPaths.includes('version') && settings.updateMask.fieldPaths.includes('rows'), 'only listed fields are touched')

  assert.equal(versionDoc.update.name, `${ROOT}/settings/brandReference/versions/${id}`)
  assert.deepEqual(versionDoc.currentDocument, { exists: false }, 'a version id is never reused')
  assert.equal(versionDoc.update.fields.by.stringValue, 'iamahmedgamal.ag@gmail.com')
  assert.equal(versionDoc.update.fields.value.mapValue.fields.rows.arrayValue.values.length, 1)

  assert.equal(audit.update.name, `${ROOT}/auditLog/${id}`)
  assert.equal(audit.update.fields.action.stringValue, 'publish_settings')
  assert.equal(audit.update.fields.detail.stringValue, 'brandReference')
  assert.deepEqual(audit.currentDocument, { exists: false })
})

test('a first publish creates the document instead of overwriting, and still writes the audit row', async () => {
  serviceAccount('first')
  const { out, commit } = await publish({ current: null, baseVersion: '' })
  assert.equal(out.code, 200)
  assert.deepEqual(commit.writes[0].currentDocument, { exists: false }, 'creation must be conditional on absence')
  assert.equal(commit.writes.length, 3)
})

test('a publish against a stale baseVersion is refused before anything is written', async () => {
  serviceAccount('stale')
  const { out, commit } = await publish({ current: DOC(`${ROOT}/settings/brandReference`), baseVersion: 'v-older' })
  assert.equal(out.code, 409)
  assert.equal(commit, undefined, 'no commit was attempted')
})
