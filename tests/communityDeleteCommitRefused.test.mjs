// The delete endpoint answered 200 {ok:true} without ever reading the result of its Firestore commit, so a refused
// write (409 FAILED_PRECONDITION from the updateTime precondition) reached the user as a successful delete: the post
// left the screen and stayed published. This drives the real handler with a commit that fails, and requires a 409.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

process.env.FIREBASE_WEB_API_KEY = 'test-key'
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id: 'p', client_email: 'sa@p.iam.gserviceaccount.com',
  private_key: crypto.generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
})

let commitStatus = 200
let docs = {}
const ok = j => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) })
const refused = status => ({ ok: false, status, json: async () => ({ error: { status: 'FAILED_PRECONDITION' } }), text: async () => 'FAILED_PRECONDITION' })
const notFound = () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' })
const fsDoc = o => ({ name: 'projects/p/databases/(default)/documents/communityPosts/post_x', updateTime: '2026-12-09T00:00:00Z', fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }])) })
globalThis.fetch = async (url, opt = {}) => {
  const u = new URL(url).href
  const method = opt.method || 'GET'
  if (u.includes('accounts:lookup')) return ok({ users: [{ localId: 'u1', email: 'u1@example.test', emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] }] })
  if (u.includes('oauth2.googleapis.com')) return ok({ access_token: 'T' })
  if (u.includes(':commit')) return commitStatus === 200 ? ok({}) : refused(commitStatus)
  if (u.includes(':runAggregationQuery') || u.includes(':runQuery')) return ok([])
  if (method === 'GET') {
    for (const [k, v] of Object.entries(docs)) if (u.split('?')[0].endsWith(k)) return ok(fsDoc(v))
    return notFound()
  }
  return ok({})
}
const res = () => { const r = { code: 0, body: null, status(c) { r.code = c; return r }, json(b) { r.body = b; return r } }; return r }
const req = body => ({ method: 'POST', headers: { authorization: 'Bearer x' }, body, query: {} })

const seed = () => { docs = { '/documents/communityPosts/post_x': { uid: 'u1', status: 'active', body: 'x' }, '/documents/communityProfiles/u1': { uid: 'u1', postsCount: 1 } } }

test('a refused commit is reported as a failed delete, never as a successful one', async () => {
  const h = (await import('../api/community.js')).default
  seed(); commitStatus = 409
  const r = res()
  await h(req({ action: 'delete_item', targetType: 'post', postId: 'post_x' }), r)
  assert.equal(r.code, 409, 'a commit firestore refused must not come back as 200')
  assert.ok(typeof r.body?.error === 'string' && r.body.error.length > 5, 'the refusal needs a message the user can act on')
  assert.notEqual(r.body?.deleted, true)
})

test('a committed delete answers with the confirmation the client removes the row on', async () => {
  const h = (await import('../api/community.js')).default
  seed(); commitStatus = 200
  const r = res()
  await h(req({ action: 'delete_item', targetType: 'post', postId: 'post_x' }), r)
  assert.equal(r.code, 200)
  assert.equal(r.body.deleted, true)
})

test('the client removes the row only on that confirmation', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')
  const line = src.split('\n').find(l => l.includes('const j = await r.json()'))
  assert.ok(line, 'the delete request still parses its response')
  assert.ok(src.includes("j.deleted !== true"), 'the list is cleared on a 200 that never confirmed the write')
  const removal = src.slice(src.indexOf('const confirmDelete'), src.indexOf('const sendReport'))
  assert.ok(removal.indexOf('j.deleted !== true') < removal.indexOf('changePosts('), 'the row is removed before the confirmation is read')
})
