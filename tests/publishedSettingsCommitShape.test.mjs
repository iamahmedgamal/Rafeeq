import test from 'node:test'
import assert from 'node:assert/strict'
import { install, serviceAccount, respond, ROOT } from './helpers/publishedSettingsFake.mjs'

// What this proves: the commit a publish sends - the document path, the fields, and the precondition
// that stops a stale publish from overwriting a newer one.
// What it cannot prove: that Firestore accepted the write. A fake client only shows the request.
// The end-to-end check stays a read-back of settings/<kind> after a real publish.
const { handlePublishedSettings } = await import('../server/_publishedSettings.js')

const ROW = { brand: 'Test Brand', company: 'Test Co', tier: 'owner-ruling', source: 'https://example.org/source', checkedAt: '2026-01-01' }
const DOC = () => ({ name: `${ROOT}/settings/brandReference`, updateTime: '2026-01-01T00:00:00Z', fields: { version: { stringValue: 'v-old' } } })

async function publish(fake, baseVersion) {
  const res = respond()
  await handlePublishedSettings({ headers: { authorization: 'Bearer test-token' }, body: { kind: 'brandReference', value: { schemaVersion: 1, rows: [ROW] }, baseVersion } }, res)
  return res.out
}

test('the commit writes the settings document, its version copy and the audit row, all conditional', async () => {
  serviceAccount('shape-existing')
  const fake = install({ current: DOC() })
  const out = await publish(fake, 'v-old')
  assert.equal(out.code, 200)
  const commit = fake.commit()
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
  serviceAccount('shape-first')
  const fake = install({ current: null })
  const out = await publish(fake, '')
  assert.equal(out.code, 200)
  assert.deepEqual(fake.commit().writes[0].currentDocument, { exists: false }, 'creation must be conditional on absence')
  assert.equal(fake.commit().writes.length, 3)
})

test('a publish against a stale baseVersion is refused before anything is written', async () => {
  serviceAccount('shape-stale')
  const fake = install({ current: DOC() })
  const out = await publish(fake, 'v-older')
  assert.equal(out.code, 409)
  assert.equal(fake.commitCall(), undefined, 'no commit was attempted')
})
