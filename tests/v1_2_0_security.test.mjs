// v1.2.0 security regressions: each test reproduces an exploit from the audit and asserts it is now blocked.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

process.env.FIREBASE_WEB_API_KEY = 'test-key'
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id: 'p', client_email: 'sa@p.iam.gserviceaccount.com',
  private_key: crypto.generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
})

// ---- tiny fetch mock ----
let lookupUser = null
let adminDoc = null
let docs = {}
const calls = []
const ok = j => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) })
const notFound = () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' })
const fsDoc = o => ({ name: 'n', updateTime: 't', fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }])) })
globalThis.fetch = async (url, opt = {}) => {
  const u = new URL(url).href
  const method = opt.method || 'GET'
  calls.push({ u, method, body: opt.body })
  if (u.includes('accounts:lookup')) return ok({ users: lookupUser ? [lookupUser] : [] })
  if (u.includes('oauth2.googleapis.com')) return ok({ access_token: 'T' })
  if (u.includes('/documents/admins/')) return adminDoc ? ok(adminDoc) : notFound()
  if (u.includes('news.google.com')) return ok('')
  if (method === 'GET') for (const [k, v] of Object.entries(docs)) if (u.split('?')[0].endsWith(k)) return ok(fsDoc(v))
  if (method === 'GET') return notFound()
  return ok({})
}
const res = () => { const r = { code: 0, body: null, status(c) { r.code = c; return r }, json(b) { r.body = b; return r } }; return r }
const req = (body, headers = {}, query = {}) => ({ method: 'POST', headers: { authorization: 'Bearer x', ...headers }, body, query })
const google = { localId: 'attacker', email: 'a@gmail.com', emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] }
const anonymous = { localId: 'anon1' }

test('radar: a spoofed x-vercel-cron header no longer bypasses auth', async () => {
  const h = (await import('../api/radar.js')).default
  lookupUser = google; adminDoc = null
  const r = res(); await h({ headers: { 'x-vercel-cron': '1' }, query: { cron: '1' } }, r)
  assert.equal(r.code, 401)
})

test('radar: publisher URL from <source url> is used for verification', async () => {
  const { pickSourceUrl, classifyRadarSource } = await import('../api/radar.js')
  const item = '<link>https://news.google.com/rss/articles/x</link><source url="https://www.cabinet.gov.eg">x</source>'
  assert.equal(classifyRadarSource(pickSourceUrl(item)).isVerifiedSource, true)
})

test('community: "../" path traversal in postId is rejected before any write', async () => {
  const h = (await import('../api/community.js')).default
  lookupUser = google; docs = { '/documents/communityProfiles/attacker': { uid: 'attacker', username: 'att' } }
  calls.length = 0
  const r = res(); await h(req({ action: 'delete_item', targetType: 'post', postId: '../rateLimits/promo_attacker' }), r)
  assert.equal(r.code, 400)
  assert.ok(!calls.some(c => c.method === 'PATCH' || c.u.includes('rateLimits/promo_attacker')))
})

test('community: anonymous sessions cannot use the community API', async () => {
  const h = (await import('../api/community.js')).default
  lookupUser = anonymous
  const r = res(); await h(req({ action: 'create_post', room: 'services', body: 'hello world' }), r)
  assert.equal(r.code, 403)
})

test('community: admin ban only touches ban fields (update mask present)', async () => {
  const h = (await import('../api/community.js')).default
  lookupUser = { ...google, email: 'iamahmedgamal.ag@gmail.com' }
  docs = { '/documents/communityProfiles/attacker': { uid: 'attacker' }, '/documents/communityProfiles/victim1': { uid: 'victim1', banned: false, mutedUntil: '', points: 731 } }
  calls.length = 0
  const r = res(); await h(req({ action: 'admin_ban', targetUid: 'victim1', mode: 'mute_24h', reason: 'x' }), r)
  assert.equal(r.code, 200)
  const commit = JSON.parse(calls.find(c => c.u.endsWith(':commit')).body)
  const profileWrite = commit.writes.find(w => w.update?.name.endsWith('communityProfiles/victim1'))
  assert.deepEqual(profileWrite.updateMask.fieldPaths.sort(), ['banned', 'mutedUntil', 'updatedAt'])
  assert.ok(!('banReason' in profileWrite.update.fields), 'ban reason is not written to the public profile')
  assert.deepEqual(profileWrite.currentDocument,{updateTime:'t'})
  assert.equal(commit.writes.length,3)
  assert.ok(commit.writes.some(w=>w.update?.fields?.action?.stringValue==='moderate_community_member'))
})

test('community: an unverified owner email gets no staff power', async () => {
  const h = (await import('../api/community.js')).default
  lookupUser = { ...google, email: 'iamahmedgamal.ag@gmail.com', emailVerified: false }
  const r = res(); await h(req({ action: 'admin_ban', targetUid: 'victim1' }), r)
  assert.equal(r.code, 403)
})

for (const [file, body] of [['transit.js', { action: 'vote', routeId: 'r1' }], ['promo.js', { action: 'redeem', code: 'RFQ-ABCDEF' }], ['family.js', { action: 'accept_invite', code: 'ABCDEFGH' }]]) {
  test(`${file}: anonymous sessions are rejected`, async () => {
    const h = (await import(`../api/${file}`)).default
    lookupUser = anonymous
    const r = res(); await h(req(body), r)
    assert.equal(r.code, 403)
  })
}

test('notify: staff with only the tickets permission cannot broadcast to everyone', async () => {
  const h = (await import('../api/notify.js')).default
  lookupUser = google
  adminDoc = { fields: { role: { stringValue: 'admin' }, perms: { mapValue: { fields: { tickets: { booleanValue: true } } } } } }
  const r = res(); await h(req({ all: true, body: 'hi' }), r)
  assert.equal(r.code, 403)
  adminDoc = null
})

test('partial updates keep untouched fields and support nested/delete paths', async () => {
  const { partialUpdateWrite, isSafeId } = await import('../server/_firebaseAdmin.js')
  const w = partialUpdateWrite('n', { status: 'hold', 'members.9x': undefined })
  assert.deepEqual(w.updateMask.fieldPaths, ['status', 'members.`9x`'])
  assert.equal(w.update.fields.members.mapValue.fields['9x'], undefined)
  assert.equal(isSafeId('../x'), false)
  assert.equal(isSafeId('post_123_ab-C'), true)
})

test('account deletion: family hand-over plan', async () => {
  const { planFamilyExit } = await import('../api/account.js')
  assert.deepEqual(planFamilyExit({ ownerUid: 'a', memberUids: ['a'] }, 'a'), { action: 'delete' })
  assert.deepEqual(planFamilyExit({ ownerUid: 'a', memberUids: ['a', 'b'] }, 'a'), { action: 'update', fields: { memberUids: ['b'], ownerUid: 'b' } })
  assert.deepEqual(planFamilyExit({ ownerUid: 'a', memberUids: ['a', 'b'] }, 'b'), { action: 'update', fields: { memberUids: ['a'] } })
})

test('community: only established accounts count toward auto-hide', async () => {
  const { isTrustedReporter } = await import('../api/community.js')
  const now = Date.UTC(2026, 10, 16)
  assert.equal(isTrustedReporter({ username: 'x', createdAt: new Date(now - 3600e3).toISOString() }, now), false)
  assert.equal(isTrustedReporter({ username: 'x', createdAt: new Date(now - 4 * 864e5).toISOString() }, now), true)
  assert.equal(isTrustedReporter({ username: '', createdAt: new Date(now - 9 * 864e5).toISOString() }, now), false)
})
