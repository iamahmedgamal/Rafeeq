// A member with more rows than one deletion pass can carry could never be deleted. executeDeletion collected every
// write, and commitAll refused more than 5000 of them, so the request ended as `failed` and each daily retry failed the
// same way. Measured: 5000 tickets never deleted, while 1200 did.
//
// A pass carries at most MAX_DELETION_WRITES writes and puts the request back in the queue; deletes and anonymising
// updates are idempotent, so the next pass continues where this one stopped and the request finishes.
import assert from 'node:assert/strict'
import test from 'node:test'

import { createAccountHandler } from '../api/account.js'

const root = 'projects/test/databases/(default)/documents'
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

function heavyAccount(tickets) {
  const calls = []
  const gone = new Set()
  const req = { state: 'requested', attempts: 0, lastError: '', lastAttemptAt: '', updateTime: '2026-11-25T00:00:00Z' }
  const reqDoc = () => ({
    name: `${root}/deletionRequests/u`,
    updateTime: req.updateTime,
    fields: {
      uid: { stringValue: 'u' }, email: { stringValue: 'x@example.invalid' },
      state: { stringValue: req.state }, scheduledFor: { stringValue: '2026-11-20T00:00:00Z' },
      attempts: { integerValue: String(req.attempts) }, lastError: { stringValue: req.lastError },
      lastAttemptAt: { stringValue: req.lastAttemptAt }, remindedAt: { stringValue: '' }
    }
  })
  const fetcher = async (url, opts = {}) => {
    const body = opts.body ? JSON.parse(opts.body) : null
    calls.push({ url, body })
    if (url.endsWith('/deletionRequests?pageSize=200')) return response({ documents: [reqDoc()] })
    if (url.endsWith('/deletionRequests/u') && !opts.method) return response(reqDoc())
    if (url.includes(':runQuery')) {
      const q = body.structuredQuery
      const col = q.from[0].collectionId
      if (col === 'tickets') {
        const off = Number(q.offset) || 0, lim = Number(q.limit) || 0
        const left = Array.from({ length: tickets }, (_, i) => `${root}/tickets/t${i}`).filter(name => !gone.has(name))
        const slice = left.slice(off, off + lim).map(name => ({ document: { name } }))
        return response([...slice, { readTime: '2026-11-25T00:00:00Z' }])
      }
      return response([{ readTime: '2026-11-25T00:00:00Z' }])
    }
    if (url.endsWith(':commit')) {
      for (const w of body.writes) {
        if (w.update?.name === `${root}/deletionRequests/u`) {
          const f = w.update.fields || {}
          if (f.state) req.state = f.state.stringValue
          if (f.attempts) req.attempts = Number(f.attempts.integerValue)
          if (f.lastError) req.lastError = f.lastError.stringValue
          if (f.lastAttemptAt) req.lastAttemptAt = f.lastAttemptAt.stringValue
          req.updateTime = `2026-11-25T00:0${(calls.length % 9) + 1}:00Z`
        }
        if (w.delete) gone.add(w.delete)
        if (w.delete === `${root}/deletionRequests/u`) req.state = 'scrubbed'
      }
      return response({ commitTime: '2026-11-25T00:00:00Z', writeResults: body.writes.map(() => ({})) })
    }
    if (url.includes('accounts:delete')) { calls.push({ url, deleted: true }); return response({}) }
    if (url.includes('?')) return response({ documents: [] })
    return response({}, 404)
  }
  const handler = createAccountHandler({
    fetcher, serviceAccount: () => ({ project_id: 'test' }),
    verifyToken: async () => ({ uid: 'u', email: 'x@example.invalid' }),
    accessToken: async () => 'offline', cronSecret: () => 'secret-0123456789abcdefg',
    nowFn: () => new Date('2026-11-25T00:00:00Z')
  })
  const res = { statusCode: 200, setHeader() {}, status(n) { this.statusCode = n; return this }, json(b) { this.body = b; return this }, end() {} }
  return {
    calls, req, res,
    run: () => handler({ method: 'POST', body: { action: 'run_deletions' }, headers: { authorization: 'Bearer secret-0123456789abcdefg' } }, res),
    deletes: () => calls.filter(c => c.body?.writes).flatMap(c => c.body.writes).filter(w => w.delete).length
  }
}

test('an account above one pass is drained across passes instead of failing', async () => {
  const h = heavyAccount(6000)
  await h.run()
  assert.equal(h.res.statusCode, 200, `first pass: ${JSON.stringify(h.res.body)}`)
  assert.notEqual(h.req.state, 'failed', 'a scope above one pass is not a failure')
  let passes = 1
  while (h.req.state !== 'scrubbed' && passes < 5) { await h.run(); passes++ }
  assert.equal(h.req.state, 'scrubbed', `finished after ${passes} passes`)
  assert.ok(h.calls.some(c => c.deleted), 'the sign-in account is removed once the data is gone')
  assert.ok(h.deletes() >= 6000, `every ticket is deleted: ${h.deletes()}`)
})

test('a small account still finishes in a single pass', async () => {
  const h = heavyAccount(50)
  await h.run()
  assert.equal(h.res.statusCode, 200)
  assert.equal(h.req.state, 'scrubbed')
  assert.ok(h.calls.some(c => c.deleted))
})
