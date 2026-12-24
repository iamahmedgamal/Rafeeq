// Account deletion review, 24 December 2026.
//
// 1. The deletion succeeded and deleted the request row in the same commit, so nothing permanent said it happened. The
//    audit row existed but carried no count and carried the raw uid - a permanent identifier for a person who asked us
//    to forget them. Now every deletion audit row carries a truncated hash and the executed row carries the number of
//    documents that went with the account.
// 2. A cron call refused for the wrong reason answered "Forbidden" whether its secret was missing, short or wrong, so a
//    queue that stopped running said nothing about why. Each state has its own code now, and a caller holding a
//    Firebase ID token (an expired session) still gets no cron code at all.
//
// Fails on the code as it stood: no ref, no removed count, and one refusal for every cron failure.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { createAccountHandler } from '../api/account.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const LONG = 'abcdefghijklmnopqrstuvwx' // 24 characters, the floor

const call = async ({ secret = LONG, authorization, staffOk = false } = {}) => {
  const handler = createAccountHandler({
    fetcher: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    serviceAccount: () => ({ project_id: 'demo', private_key: 'k', client_email: 'e@example.test' }),
    accessToken: async () => 'token',
    verifyToken: async () => null,
    requireStaffFn: async () => (staffOk ? { ok: true, email: 'staff@example.test' } : { ok: false, status: 403, error: 'Forbidden' }),
    cronSecret: () => secret,
  })
  const out = { code: 0, body: null }
  const res = {
    setHeader: () => {},
    status(c) { out.code = c; return { json: b => { out.body = b; return out }, end: () => out } },
    end() { return out },
  }
  const headers = authorization ? { authorization } : {}
  await handler({ method: 'POST', query: {}, headers, body: { action: 'run_deletions' } }, res)
  return out
}

test('a short server secret, a wrong secret and a missing secret each answer with their own code', async () => {
  const short = await call({ secret: 'tooshort', authorization: 'Bearer tooshort' })
  assert.equal(short.body?.code, 'cron_secret_short', 'a short server secret is not named as one')

  const wrong = await call({ authorization: 'Bearer not-the-secret-at-all-xx' })
  assert.equal(wrong.body?.code, 'cron_secret_mismatch', 'a wrong secret still answers like an ordinary refusal')

  const missing = await call({})
  assert.equal(missing.body?.code, 'cron_header_missing', 'a cron call with no key is not named as one')
})

test('an expired staff session is not told it has a cron problem', async () => {
  const jwt = await call({ authorization: 'Bearer eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln' })
  assert.equal(jwt.body?.code, undefined, 'a person whose session ended was told the cron secret was wrong')
  assert.ok(jwt.code >= 400)
})

test('the deletion audit rows carry a hash, never a raw uid, and the executed row counts what went', () => {
  const account = read('api/account.js')
  assert.doesNotMatch(account, /action: 'deletion_(executing|failed|cancelled|requested)', uid \}/, 'an audit row still carries the raw uid')
  assert.match(account, /action: 'deletion_executing', ref: accountRef\(uid\)/, 'the pre-deletion row has no reference')
  assert.match(account, /action: 'deletion_executed', ref: accountRef\(uid\), removed: Number\(result\.removed\) \|\| 0/, 'the executed row counts the documents but carries no reference, so a uid lookup cannot tie the execution to the account')
  assert.match(account, /function accountRef\(uid\)/, 'the reference helper is missing')
})

// The heartbeat: every run leaves a row, including a run that found nothing. The absence of a row is then evidence
// that the cron never called, which is the only way to answer "is the queue alive" without Cloudflare's logs.
const runOnce = async ({ authorization, staffOk = false } = {}) => {
  const commits = []
  const handler = createAccountHandler({
    fetcher: async (url, init) => {
      if (String(url).includes('/deletionRequests?')) return { ok: true, status: 200, json: async () => ({ documents: [] }) }
      if (String(url).endsWith(':commit')) { commits.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({}) } }
      return { ok: false, status: 404, json: async () => ({}) }
    },
    serviceAccount: () => ({ project_id: 'demo', private_key: 'k', client_email: 'e@example.test' }),
    accessToken: async () => 'token',
    verifyToken: async () => null,
    requireStaffFn: async () => (staffOk ? { ok: true, email: 'staff@example.test' } : { ok: false, status: 403, error: 'Forbidden' }),
    cronSecret: () => LONG,
  })
  const out = { code: 0, body: null }
  const res = {
    setHeader: () => {},
    status(c) { out.code = c; return { json: b => { out.body = b; return out }, end: () => out } },
    end() { return out },
  }
  const headers = authorization ? { authorization } : {}
  await handler({ method: 'POST', query: {}, headers, body: { action: 'run_deletions' } }, res)
  return { out, commits }
}

test('a run that found nothing still leaves a heartbeat naming who called it', async () => {
  const cron = await runOnce({ authorization: `Bearer ${LONG}` })
  assert.equal(cron.out.code, 200)
  const write = cron.commits.flatMap(c => c.writes || []).find(w => w.update?.name?.includes('/auditLog/'))
  assert.ok(write, 'a run with an empty queue left no trace at all')
  const fields = write.update.fields
  assert.equal(fields.action.stringValue, 'deletion_cron_run', 'the row is not a run pulse')
  assert.equal(fields.by.stringValue, 'cron', 'the pulse does not say the cron called it')
  assert.equal(fields.seen.integerValue, '0')
  assert.equal(fields.executed.integerValue, '0')

  const staff = await runOnce({ staffOk: true })
  const staffWrite = staff.commits.flatMap(c => c.writes || []).find(w => w.update?.name?.includes('/auditLog/'))
  assert.equal(staffWrite.update.fields.by.stringValue, 'staff@example.test', 'a manual run does not say who pressed it')
})
