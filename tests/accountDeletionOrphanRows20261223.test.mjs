// P0 #3 (Muse, 22 Dec 2026): deletion left rows behind that carry the person's uid - their suggestions, their
// install/event rows, one AI usage line, the reports they filed, and both sides of a referral. The account was scrubbed
// and the person's own rows stayed, readable by staff, forever. This drives the real handler against a fake Firestore
// that holds exactly one row in each of those collections and asserts what happens to it.
import assert from 'node:assert/strict'
import test from 'node:test'

import { createAccountHandler } from '../api/account.js'

const root = 'projects/test/databases/(default)/documents'
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

function harness() {
  const calls = []
  const req = { state: 'requested', attempts: 0, lastError: '', lastAttemptAt: '', updateTime: '2026-12-23T00:00:00Z' }
  const reqDoc = () => ({
    name: `${root}/deletionRequests/u`,
    updateTime: req.updateTime,
    fields: {
      uid: { stringValue: 'u' }, email: { stringValue: 'x@example.invalid' },
      state: { stringValue: req.state }, scheduledFor: { stringValue: '2026-12-20T00:00:00Z' },
      attempts: { integerValue: String(req.attempts) }, lastError: { stringValue: req.lastError },
      lastAttemptAt: { stringValue: req.lastAttemptAt }, remindedAt: { stringValue: '' }
    }
  })
  // One row per collection, keyed by the field the deletion query filters on.
  const rows = {
    'suggestions|uid': `${root}/suggestions/s1`,
    'events|u': `${root}/events/e1`,
    'aiUsageLogs|uid': `${root}/aiUsageLogs/a1`,
    'communityReports|reporterUid': `${root}/communityReports/rep1`,
    'referrals|inviteeUid': `${root}/referrals/r_invitee`,
    'referrals|inviterUid': `${root}/referrals/r_inviter`
  }
  const fetcher = async (url, opts = {}) => {
    const body = opts.body ? JSON.parse(opts.body) : null
    calls.push({ url, body })
    if (url.endsWith('/deletionRequests?pageSize=200')) return response({ documents: [reqDoc()] })
    if (url.endsWith('/deletionRequests/u') && !opts.method) return response(reqDoc())
    if (url.includes(':runQuery')) {
      const q = body.structuredQuery
      const col = q.from[0].collectionId
      const field = q.where?.fieldFilter?.field?.fieldPath || ''
      const hit = rows[`${col}|${field}`]
      return response([...(hit ? [{ document: { name: hit } }] : []), { readTime: '2026-12-23T00:00:00Z' }])
    }
    if (url.endsWith(':commit')) {
      for (const w of body.writes) {
        if (w.update?.name === `${root}/deletionRequests/u`) {
          const f = w.update.fields || {}
          if (f.state) req.state = f.state.stringValue
          if (f.attempts) req.attempts = Number(f.attempts.integerValue)
        }
        if (w.delete === `${root}/deletionRequests/u`) req.state = 'scrubbed'
      }
      return response({ commitTime: '2026-12-23T00:00:00Z', writeResults: body.writes.map(() => ({})) })
    }
    if (url.includes('accounts:delete')) return response({})
    if (url.includes('?')) return response({ documents: [] })
    return response({}, 404)
  }
  const handler = createAccountHandler({
    fetcher, serviceAccount: () => ({ project_id: 'test' }),
    verifyToken: async () => ({ uid: 'u', email: 'x@example.invalid' }),
    accessToken: async () => 'offline', cronSecret: () => 'secret-0123456789abcdefg',
    nowFn: () => new Date('2026-12-23T00:00:00Z')
  })
  const res = { statusCode: 200, setHeader() {}, status(n) { this.statusCode = n; return this }, json(b) { this.body = b; return this }, end() {} }
  const writes = () => calls.filter(c => c.body?.writes).flatMap(c => c.body.writes)
  return {
    req, res, calls, writes,
    run: () => handler({ method: 'POST', body: { action: 'run_deletions' }, headers: { authorization: 'Bearer secret-0123456789abcdefg' } }, res)
  }
}

test('the rows the account left behind are found by the field each one is keyed on', async () => {
  const h = harness()
  await h.run()
  assert.equal(h.res.statusCode, 200, JSON.stringify(h.res.body))
  const fields = h.calls.filter(c => c.url.includes(':runQuery')).map(c => {
    const q = c.body.structuredQuery
    return `${q.from[0].collectionId}|${q.where?.fieldFilter?.field?.fieldPath}`
  })
  for (const wanted of ['suggestions|uid', 'events|u', 'aiUsageLogs|uid', 'communityReports|reporterUid', 'referrals|inviteeUid', 'referrals|inviterUid']) {
    assert.ok(fields.includes(wanted), `${wanted} is queried: ${fields.join(', ')}`)
  }
})

test('their own rows are deleted; rows about other people keep the record and lose the person', async () => {
  const h = harness()
  await h.run()
  assert.equal(h.req.state, 'scrubbed')
  const deleted = h.writes().filter(w => w.delete).map(w => w.delete)
  for (const name of [`${root}/suggestions/s1`, `${root}/events/e1`, `${root}/aiUsageLogs/a1`, `${root}/referrals/r_invitee`]) {
    assert.ok(deleted.includes(name), `${name} is deleted`)
  }
  const updates = new Map(h.writes().filter(w => w.update).map(w => [w.update.name, w.update.fields || {}]))
  // A report is evidence about content that is still up: the row stays, the reporter's identity and words go.
  const report = updates.get(`${root}/communityReports/rep1`)
  assert.ok(report, 'the report row survives')
  assert.equal(report.reporterUid.stringValue, '')
  assert.equal(report.note.stringValue, '')
  assert.equal(report.preview.stringValue, '')
  // A referral row belongs to the invitee's ledger: it stays, the inviter link goes.
  const referral = updates.get(`${root}/referrals/r_inviter`)
  assert.ok(referral, 'the invitee’s referral row survives')
  assert.equal(referral.inviterUid.stringValue, '')
})
