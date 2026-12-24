// The uid lookup: three counts, one key, a row on every call.
//
// The deletion queue being empty proved nothing about Firebase Auth, and the dashboard could not ask about one uid
// (account deletion review, 23 Dec 2026). GET /api/account-admin/lookup answers with counts only, behind the admin key,
// and writes an audit row before it answers (owner's three rules, 24 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createAccountAdminHandler } from '../server/_accountAdminLookup.js'

const SECRET = 'a'.repeat(32)
const UID = 'uid-1234567890'
const sa = { project_id: 'demo', private_key: 'k', client_email: 'e@example.test' }

const reply = (status, body) => ({ ok: status === 200, status, json: async () => body, text: async () => JSON.stringify(body) })
const call = (handler, { method = 'GET', authorization, uid = UID } = {}) => {
  const out = { status: 0, body: null }
  const res = {
    status(code) { out.status = code; return this },
    json(body) { out.body = body; return this },
    end() { return this }
  }
  return handler({ method, headers: authorization === undefined ? {} : { authorization }, query: uid === null ? {} : { uid } }, res).then(() => out)
}

function handlerWith({ auditCommitOk = true, auditRows = [], calls = [], planDeletion = async () => ({ names: [] }) } = {}) {
  const fetcher = async (url, init = {}) => {
    calls.push(String(url))
    if (String(url).endsWith(':commit')) {
      calls.push('commit:' + (auditCommitOk ? 'ok' : 'refused'))
      return reply(auditCommitOk ? 200 : 500, {})
    }
    if (String(url).includes('accounts:lookup')) return reply(200, { users: [] })
    if (String(url).endsWith(':runQuery')) {
      const body = JSON.parse(init.body || '{}')
      const collection = body?.structuredQuery?.from?.[0]?.collectionId
      if (collection === 'auditLog') return reply(200, auditRows)
      return reply(200, [])
    }
    if (String(url).endsWith(':batchGet')) return reply(200, [])
    if (String(url).includes(':commit')) return reply(200, {})
    // The plan reads the profile to release the username reservation; an account that is gone has none.
    if (String(url).includes('/communityProfiles/')) return reply(404, {})
    // Subcollection listings the deletion plan walks: an empty page is a real answer.
    return reply(200, { documents: [] })
  }
  return createAccountAdminHandler({ fetcher, serviceAccount: () => sa, accessToken: async () => 'token', cronSecret: () => SECRET, nowFn: () => new Date('2026-12-24T12:00:00.000Z'), planDeletion })
}

test('the route answers only to the admin key', async () => {
  const handler = handlerWith()
  assert.equal((await call(handler, {})).status, 401)
  assert.equal((await call(handler, {})).body.code, 'cron_header_missing')
  const wrong = await call(handler, { authorization: 'Bearer ' + 'b'.repeat(32) })
  assert.equal(wrong.status, 401)
  assert.equal(wrong.body.code, 'cron_mismatch')
  const short = createAccountAdminHandler({ serviceAccount: () => sa, cronSecret: () => 'short' })
  assert.equal((await call(short, { authorization: 'Bearer short' })).body.code, 'cron_secret_short')
  assert.equal((await call(handler, { method: 'POST', authorization: 'Bearer ' + SECRET })).status, 405)
  assert.equal((await call(handler, { authorization: 'Bearer ' + SECRET, uid: 'bad id' })).body.code, 'invalid_uid')
})

test('an answer never goes out without the audit row, and a refused row is the answer', async () => {
  const calls = []
  const refused = await call(handlerWith({ auditCommitOk: false, calls }), { authorization: 'Bearer ' + SECRET })
  assert.equal(refused.status, 503)
  assert.equal(refused.body.code, 'audit_unavailable')
  assert.equal(calls.some(u => String(u).includes('accounts:lookup')), false, 'the lookup ran without a record of the call')
})

test('the answer is three counts: whether auth still has the user, how many documents are left, which rows exist', async () => {
  const ref = createHash('sha256').update(UID).digest('hex').slice(0, 16)
  const rows = [
    { document: { fields: { action: { stringValue: 'deletion_requested' }, ref: { stringValue: ref } } } },
    { document: { fields: { action: { stringValue: 'deletion_executing' }, ref: { stringValue: ref } } } },
    { document: { fields: { action: { stringValue: 'deletion_executed' }, ref: { stringValue: ref } } } },
    { document: { fields: { action: { stringValue: 'publish_settings' } } } }
  ]
  const out = await call(handlerWith({ auditRows: rows, planDeletion: async () => ({ names: ['a', 'b', 'c'] }) }), { authorization: 'Bearer ' + SECRET })
  assert.equal(out.status, 200)
  assert.deepEqual(Object.keys(out.body).sort(), ['audit', 'authExists', 'firestoreDocCount'])
  assert.equal(out.status, 200, JSON.stringify(out.body))
  assert.equal(out.body.authExists, false, 'a deleted user must read as gone')
  assert.equal(out.body.firestoreDocCount, 3, 'the count is not the plan\'s list')
  assert.deepEqual(out.body.audit, { requested: true, executing: true, executed: true })
})

test('the count comes from the deletion path itself, not from a second list', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../server/_accountAdminLookup.js', import.meta.url), 'utf8')
  assert.match(src, /planDeletion\(\{ sa, uid, email: '', fetcher, accessToken: async \(\) => token, nowFn: \(\) => now, plan: true \}\)/, 'the count does not come from the deletion plan')
  assert.match(src, /planDeletion = executeDeletion/, 'the plan is not the real deletion path by default')
  const account = (await import('node:fs')).readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.match(account, /if \(plan\) \{/, 'executeDeletion has no plan mode')
  assert.match(account, /names: unique\.filter\(w => w\.delete\)/, 'the plan does not return the delete list')
})
