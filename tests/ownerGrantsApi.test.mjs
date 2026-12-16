import test from 'node:test'
import assert from 'node:assert/strict'
import { requireStaff } from '../server/_auth.js'
import { handleOwnerGrant } from '../server/_ownerGrantHandler.js'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'

const [root] = ROOT_OWNER_EMAILS
const req = email => ({ headers: { authorization: 'Bearer token-' + email } })

// One fake Firestore behind the API: a grant row per email and a staff row per email, nothing else.
const boundary = (grants = {}, staff = {}) => {
  const commits = []
  const fetcher = async (url, init = {}) => {
    const href = String(url)
    if (href.includes('identitytoolkit')) {
      const email = href.includes('denied') ? '' : String(init.body ? JSON.parse(init.body).idToken : '').replace('token-', '')
      return { ok: true, json: async () => ({ users: email ? [{ localId: 'uid-' + email, email, emailVerified: true }] : [] }) }
    }
    if (href.includes(':commit')) { commits.push(JSON.parse(init.body).writes); return { ok: true } }
    const grant = href.match(/ownerGrants\/([^/?]+)/)
    if (grant) {
      const row = grants[decodeURIComponent(grant[1])]
      return row ? { ok: true, json: async () => ({ fields: { active: { booleanValue: row.active === true } } }) } : { ok: false }
    }
    const staffMatch = href.match(/admins\/([^/?]+)/)
    if (staffMatch) {
      const row = staff[decodeURIComponent(staffMatch[1])]
      return row ? { ok: true, json: async () => ({ fields: { role: { stringValue: row.role }, perms: { mapValue: { fields: {} } } } }) } : { ok: false }
    }
    return { ok: false }
  }
  return { commits, fetcher }
}

test('a granted owner passes the API, and a revoked one is refused', async () => {
  const { fetcher } = boundary({ 'granted@example.test': { active: true }, 'revoked@example.test': { active: false } })
  const granted = await requireStaff(req('granted@example.test'), null, { fetcher })
  assert.equal(granted.ok, true)
  assert.equal(granted.role, 'owner')
  const revoked = await requireStaff(req('revoked@example.test'), null, { fetcher })
  assert.equal(revoked.ok, false)
  assert.equal(revoked.status, 403)
})

test('a root owner needs no grant row and no staff row', async () => {
  const { fetcher } = boundary({}, {})
  const result = await requireStaff(req(root), null, { fetcher })
  assert.equal(result.ok, true)
  assert.equal(result.role, 'owner')
})

test('a revoked owner calling the grant endpoint gets 403 and leaves no document and no audit event', async () => {
  const { fetcher, commits } = boundary({ 'revoked@example.test': { active: false } })
  const res = { statusCode: 0, body: null }
  res.status = code => ({ json: body => { res.statusCode = code; res.body = body; return res } })
  await handleOwnerGrant(req('revoked@example.test'), res, {
    requireStaffFn: r => requireStaff(r, null, { fetcher }),
    serviceAccount: () => ({ project_id: 'rafeeq-test' }),
    accessToken: async () => 'sa-token',
    fetcher
  })
  assert.equal(res.statusCode, 403)
  assert.equal(commits.length, 0)
})

test('a granted owner calling the grant endpoint is refused the same way', async () => {
  const { fetcher, commits } = boundary({ 'granted@example.test': { active: true } })
  const res = { statusCode: 0, body: null }
  res.status = code => ({ json: body => { res.statusCode = code; res.body = body; return res } })
  await handleOwnerGrant(req('granted@example.test'), res, {
    requireStaffFn: r => requireStaff(r, null, { fetcher }),
    serviceAccount: () => ({ project_id: 'rafeeq-test' }),
    accessToken: async () => 'sa-token',
    fetcher
  })
  assert.equal(res.statusCode, 403)
  assert.equal(commits.length, 0)
})
