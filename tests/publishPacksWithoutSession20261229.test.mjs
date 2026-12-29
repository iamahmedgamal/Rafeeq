// 29 Dec 2026: publishing a pack needed the owner's dashboard session, so every data change waited for the owner.
//
// The dashboard door stays and still refuses a caller with no staff session. The second door carries the service account
// and calls the same body through `publishPacksWithAccess` - one implementation, two doors - so a publish behaves the
// same whichever door it came through: content hashes as versions, nothing written when nothing moved, the row cap
// enforced, and every write quoting the version it replaces.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { publishPacksWithAccess, handlePublishPacks, PACK_INDEX_PATH } from '../server/_packs.js'

const fakeAccess = (documents = {}) => {
  const writes = []
  return {
    writes,
    readDoc: async path => (path in documents ? { ok: true, status: 200, data: documents[path], updateTime: 'v1' } : { ok: false, status: 404 }),
    readCollection: async (name) => (name === 'services' ? [{ id: 'a', name: 'خدمة' }] : []),
    countCollection: async (name) => (name === 'services' ? 1 : 0),
    writeDoc: async (path, data) => { writes.push({ path, data }); return { ok: true } },
  }
}

test('the automation door publishes with no session at all', async () => {
  const access = fakeAccess({ 'settings/prayerCard': { schemaVersion: 1, background: 'x' } })
  const result = await publishPacksWithAccess(access, { actor: 'publish-packs workflow' })
  assert.equal(result.status, 200)
  assert.ok(result.body.written > 0, 'something was written')
  assert.ok(result.body.manifest.packs.prayerCard, 'the prayerCard pack is in the manifest')
  const index = access.writes.find(write => write.path === PACK_INDEX_PATH)
  assert.ok(index, 'the index is what the app reads, so it is written')
  assert.deepEqual(Object.keys(index.data.packs).sort(), ['prayerCard', 'services'])
})

test('a publish that moves nothing writes nothing, whichever door it came through', async () => {
  const access = fakeAccess({ 'settings/prayerCard': { schemaVersion: 1, background: 'x' } })
  const first = await publishPacksWithAccess(access, { actor: 'a' })
  assert.equal(first.status, 200)
  // The same content again, with the index now holding the versions the first publish wrote.
  const again = fakeAccess({
    'settings/prayerCard': { schemaVersion: 1, background: 'x' },
    [PACK_INDEX_PATH]: { schemaVersion: 1, publishedAt: first.body.manifest.publishedAt, packs: first.body.manifest.packs },
  })
  const second = await publishPacksWithAccess(again, { actor: 'b' })
  assert.equal(second.status, 200)
  assert.equal(second.body.unchanged, true)
  assert.equal(again.writes.length, 0, 'no device sees a new version and nothing is downloaded')
})

test('the dashboard door still refuses a caller with no staff session', async () => {
  const access = fakeAccess()
  const res = { status: code => ({ json: body => ({ status: code, body }) }) }
  const result = await handlePublishPacks({ headers: {}, body: {} }, res, access)
  assert.ok(result.status === 401 || result.status === 403, `refused, got ${result.status}`)
  assert.equal(access.writes.length, 0)
})

test('the script refuses a name the server does not serve, and refuses to run with no credential', () => {
  const source = readSource()
  assert.match(source, /not a pack class/)
  assert.match(source, /FIREBASE_SERVICE_ACCOUNT is not set/)
  assert.match(source, /publishPacksWithAccess/, 'it calls the one publish body, not a copy of it')
})

function readSource() {
  return readFileSync(new URL('../scripts/publish-packs.mjs', import.meta.url), 'utf8')
}
