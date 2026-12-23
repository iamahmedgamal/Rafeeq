import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccountHandler } from '../api/account.js'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'

const root = 'projects/test/databases/(default)/documents'
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })
function harness() {
  const docs = new Map()
  const fetcher = async (url, opts = {}) => {
    const body = opts.body ? JSON.parse(opts.body) : null
    if (url.endsWith(':commit')) {
      for (const w of body.writes) {
        if (w.delete) { docs.delete(w.delete); continue }
        const name = w.update.name
        if (w.currentDocument?.exists === false && docs.has(name)) return response({ error: { status: 'ALREADY_EXISTS' } }, 409)
        if (w.currentDocument?.updateTime && docs.get(name)?.updateTime !== w.currentDocument.updateTime) return response({ error: { status: 'FAILED_PRECONDITION' } }, 412)
        const prev = docs.get(name)
        const fields = w.updateMask ? { ...(prev?.fields || {}), ...w.update.fields } : w.update.fields
        docs.set(name, { name, fields, updateTime: '2026-12-12T00:00:01Z' })
      }
      return response({ commitTime: '2026-12-12T00:00:01Z', writeResults: body.writes.map(() => ({})) })
    }
    const path = url.split('/documents/')[1]?.split('?')[0]
    if (path === 'deletionRequests') return response({ documents: [...docs.values()].filter(d => d.name.includes('/deletionRequests/')) })
    const doc = docs.get(root + '/' + path)
    return doc ? response(doc) : response({}, 404)
  }
  const handler = createAccountHandler({
    fetcher, serviceAccount: () => ({ project_id: 'test' }),
    verifyToken: async () => ({ uid: 'u', email: 'a@b.c' }), accessToken: async () => 'offline',
    requireStaffFn: async () => ({ ok: true, email: 'staff@x.y' }), cronSecret: () => 'secret-0123456789abcdefg',
    nowFn: () => new Date('2026-12-12T00:00:00Z')
  })
  const call = async (body, headers = {}) => {
    const res = { code: 200, setHeader() {}, status(n) { this.code = n; return this }, json(b) { this.body = b; return this }, end() {} }
    await handler({ method: 'POST', body, headers }, res)
    return res
  }
  return { docs, call }
}

test('request records a 7-day queue entry, no vault choice, and is idempotent', async () => {
  const h = harness()
  const r = await h.call({ action: 'request_deletion', confirm: true, source: 'website' })
  assert.equal(r.code, 200)
  assert.equal(r.body.request.state, 'requested')
  assert.equal(r.body.request.scheduledFor, '2026-12-19T00:00:00.000Z')
  // 22 Dec 2026 (Ahmed): the request used to record keep|delete for the encrypted copy and nothing read it. The
  // cloud copy is deleted either way, and a backup in the person's own Drive is theirs to delete. So the field is
  // gone rather than promised; what the pages and the app say carries the truth now.
  assert.equal('vaultDecision' in r.body.request, false, 'no vault choice is recorded, because none is honoured')
  assert.equal(r.body.request.source, 'website')
  const again = await h.call({ action: 'request_deletion', confirm: true })
  assert.equal(again.body.existing, true)
  assert.equal(again.body.request.scheduledFor, '2026-12-19T00:00:00.000Z')
})

test('user can read status and cancel before scheduledFor; email is scrubbed on cancel', async () => {
  const h = harness()
  await h.call({ action: 'request_deletion', confirm: true })
  const st = await h.call({ action: 'deletion_status' })
  assert.equal(st.body.request.state, 'requested')
  const c = await h.call({ action: 'cancel_deletion' })
  assert.equal(c.body.state, 'cancelled')
  const doc = h.docs.get(root + '/deletionRequests/u')
  assert.equal(fromFsDoc(doc).email, '')
  const again = await h.call({ action: 'cancel_deletion' })
  assert.equal(again.code, 409)
})

test('admin list shows the queue; run_deletions before due only reminds inside the last day', async () => {
  const h = harness()
  await h.call({ action: 'request_deletion', confirm: true })
  const list = await h.call({ action: 'admin_list_deletions' })
  assert.equal(list.body.requests.length, 1)
  const run = await h.call({ action: 'run_deletions' }, { authorization: 'Bearer secret-0123456789abcdefg' })
  assert.equal(run.body.executed, 0)
  assert.equal(run.body.reminded, 0)
})

test('admin/automatic queue listing follows pagination beyond the first page', async () => {
  const doc = uid => ({ name: `${root}/deletionRequests/${uid}`, updateTime: '2026-12-12T00:00:00Z', fields: toFsDoc({ uid, email: '', state: 'requested', scheduledFor: '2026-12-19T00:00:00.000Z', attempts: 0 }) })
  const urls = []
  const handler = createAccountHandler({
    fetcher: async url => {
      urls.push(url)
      return url.includes('pageToken=next')
        ? response({ documents: [doc('u2')] })
        : response({ documents: [doc('u1')], nextPageToken: 'next' })
    },
    serviceAccount: () => ({ project_id: 'test' }), accessToken: async () => 'offline',
    requireStaffFn: async () => ({ ok: true, email: 'staff@x.y' })
  })
  const res = { code: 200, setHeader() {}, status(n) { this.code = n; return this }, json(b) { this.body = b; return this }, end() {} }
  await handler({ method: 'POST', body: { action: 'admin_list_deletions' }, headers: {} }, res)
  assert.equal(res.code, 200)
  assert.deepEqual(res.body.requests.map(r => r.uid), ['u1', 'u2'])
  // Two page reads and nothing else. Names are resolved on the screen now, for the rows it draws and once per
  // account per session; the listing itself must not read users/ at all, because a read per row on every open is
  // what spent the Firestore quota.
  assert.equal(urls.length, 2)
  assert.equal(urls.filter(u => u.includes('/users/')).length, 0)
})

test('an anonymous session cannot use the deletion queue', async () => {
  const handler = createAccountHandler({
    fetcher: async () => response({}, 404),
    serviceAccount: () => ({ project_id: 'test' }),
    verifyToken: async () => ({ uid: 'anon1', email: '', isAnonymous: true }),
    accessToken: async () => 'offline',
    requireStaffFn: async () => ({ ok: false, status: 403 }),
    cronSecret: () => 'secret-0123456789abcdefg',
    nowFn: () => new Date('2026-12-12T00:00:00Z')
  })
  for (const body of [
    { action: 'request_deletion', confirm: true },
    { action: 'deletion_status' },
    { action: 'cancel_deletion' },
  ]) {
    const res = { code: 200, setHeader() {}, status(n) { this.code = n; return this }, json(b) { this.body = b; return this }, end() {} }
    await handler({ method: 'POST', body, headers: {} }, res)
    assert.equal(res.code, 401, body.action)
  }
})
