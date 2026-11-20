import assert from 'node:assert/strict'
import test from 'node:test'
import { authorizeExport, createExportHandler, loadExportPage, parseExportScope, redactExportCredentials } from '../server/_customerExport.js'
import { createExportWriter } from '../src/admin/customerExportFormat.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

const now = Date.parse('2026-11-20T10:00:00Z')
const staff = { ok: true, role: 'owner', email: 'owner@example.test' }
const project = 'rfq-test'
const root = `projects/${project}/databases/(default)/documents`
const bearer = claims => 'a.' + Buffer.from(JSON.stringify({
  aud: project, iss: `https://securetoken.google.com/${project}`, email: staff.email,
  email_verified: true, auth_time: now / 1000 - 25, firebase: { sign_in_provider: 'google.com' },
  ...claims
})).toString('base64url') + '.test'
const docs = entries => Response.json(entries.map(([path, data]) => ({ document: { name: root + '/' + path, fields: toFsDoc(data) } })))
const createResponse = () => ({
  code: 0, payload: null, headers: {}, setHeader(key, value) { this.headers[key] = value },
  status(code) { this.code = code; return this }, json(payload) { this.payload = payload; return this }
})
const request = (body, claims) => ({ headers: { authorization: 'Bearer ' + bearer(claims) }, body })

test('customer export requires the owner and a fresh Google sign-in in the expected project', () => {
  assert.equal(authorizeExport(staff, bearer(), project, now), 200)
  assert.equal(authorizeExport({ ...staff, role: 'superadmin' }, bearer(), project, now), 403)
  assert.equal(authorizeExport(staff, bearer({ auth_time: now / 1000 - 601 }), project, now), 401)
  assert.equal(authorizeExport(staff, bearer({ aud: 'other' }), project, now), 401)
  assert.equal(authorizeExport(staff, bearer({ firebase: { sign_in_provider: 'password' } }), project, now), 401)
  assert.equal(authorizeExport(staff, bearer({ email_verified: false }), project, now), 401)
})

test('export scope validates groups, IDs and calendar days', () => {
  assert.equal(parseExportScope({ section: 'fcmTokens' }), null)
  assert.equal(parseExportScope({ uid: '../test' }), null)
  assert.equal(parseExportScope({ from: '2026-02-30' }), null)
  assert.equal(parseExportScope({ from: '2026-11-20', to: '2026-11-19' }), null)
  assert.deepEqual(parseExportScope({ section: 'support', uid: 'user-1', to: '2026-11-20' }), { section: 'support', uid: 'user-1', from: '', to: '2026-11-20' })
})

test('the endpoint rejects a superadmin before touching a credential or data source', async () => {
  const handler = createExportHandler({
    checkStaff: async () => ({ ...staff, role: 'superadmin' }),
    serviceAccount: () => assert.fail('should not touch a service account')
  })
  const response = createResponse()
  await handler(request({ section: 'all' }), response)
  assert.equal(response.code, 403)
  assert.match(response.headers['Cache-Control'], /no-store/)
})

test('payment export excludes deleted records and receipts while keeping details and the original path', async () => {
  const result = await loadExportPage({
    state: { scope: parseExportScope({ section: 'payments', uid: 'user-1', from: '2026-11-19', to: '2026-11-20' }), index: 1, readTime: new Date(now).toISOString() },
    project, ds: 'service', fetcher: async (_url, options) => {
      const { structuredQuery, readTime } = JSON.parse(options.body)
      assert.equal(readTime, new Date(now).toISOString())
      assert.equal(structuredQuery.from[0].collectionId, 'paymentRequests')
      assert.ok(!structuredQuery.select.fields.some(item => item.fieldPath === 'receiptData'))
      return docs([
        ['paymentRequests/p1', { uid: 'user-1', email: 'user@example.test', payerAccount: 'payer', amount: 20, currency: 'EGP', method: 'InstaPay (EGP)', createdAt: '2026-11-20T23:00:00Z', status: 'pending', receiptData: 'private', txRef: { token: 'hidden' } }],
        ['paymentRequests/p2', { uid: 'user-1', createdAt: '2026-11-20', accountDeletedAt: '2026-11-20' }],
        ['paymentRequests/p3', { uid: 'user-2', createdAt: '2026-11-20' }],
        ['paymentRequests/p4', { uid: 'user-1', createdAt: '2026-11-21' }]
      ])
    }
  })
  const [record] = result.records
  assert.equal(result.records.length, 1)
  assert.equal(record.path, 'paymentRequests/p1')
  assert.equal(record.data.email, 'user@example.test')
  assert.equal(record.data.payerAccount, 'payer')
  assert.doesNotMatch(JSON.stringify(record), /private|hidden/)
})

test('ticket threads preserve their parent path and only expose the requested owner’s conversations', async () => {
  const result = await loadExportPage({
    state: { scope: parseExportScope({ section: 'support', uid: 'user-1' }), index: 1, readTime: new Date(now).toISOString() },
    project, ds: 'service', fetcher: async url => {
      if (url.includes(':runQuery')) return docs([['tickets/t1/thread/m1', { text: 'support reply' }], ['tickets/t2/thread/m2', { text: 'private other' }], ['other/p1/thread/other', { text: 'wrong parent' }]])
      return Response.json({ fields: toFsDoc({ uid: url.includes('/t1?') ? 'user-1' : 'user-2' }) })
    }
  })
  assert.deepEqual(result.records, [{ id: 'm1', path: 'tickets/t1/thread/m1', data: { text: 'support reply' } }])
})

test('signed cursor resumes the same export; altered cursors and unaudited pages do not release data', async () => {
  let failAudit = false
  const audits = []
  const fetcher = async (url, options) => {
    if (url.endsWith('/customerExportAudit')) {
      audits.push(JSON.parse(options.body).fields.status.stringValue)
      return failAudit ? new Response(null, { status: 403 }) : Response.json({})
    }
    if (url.includes(':batchGet')) return Response.json({ users: [{ localId: 'u1', email: 'user@example.test', passwordHash: 'never' }], nextPageToken: 'next' })
    assert.fail('unexpected export source ' + url)
  }
  const handler = createExportHandler({ checkStaff: async () => staff, serviceAccount: () => ({ private_key: 'test-only', project_id: project }), token: async () => 'test', fetcher, now: () => now })
  const first = createResponse()
  await handler(request({ section: 'accounts' }), first)
  assert.equal(first.code, 200)
  assert.deepEqual(audits, ['started', 'page'])
  assert.doesNotMatch(JSON.stringify(first.payload.records), /passwordHash|never/)
  assert.ok(first.payload.cursor)
  const altered = createResponse()
  await handler(request({ cursor: first.payload.cursor + 'x' }), altered)
  assert.equal(altered.code, 400)
  const next = createResponse()
  failAudit = true
  await handler(request({ cursor: first.payload.cursor }), next)
  assert.equal(next.code, 503)
  assert.equal(next.payload.records, undefined)
})

test('JSON export parts preserve source paths and counts; CSV quotes user spreadsheet input', () => {
  const page = { section: 'support', collection: 'tickets', records: [{ path: 'tickets/t1', id: 't1', data: { email: '=FORMULA()', text: 'ticket' } }] }
  const json = createExportWriter('json', { id: 'export1', part: 1 })
  const parsed = JSON.parse(json.start + json.page(page) + json.finish(true))
  assert.equal(parsed.records[0].path, 'tickets/t1')
  assert.deepEqual(parsed.summary, { counts: { tickets: 1 }, total: 1, partial: true })
  const csv = createExportWriter('csv', {})
  assert.match(csv.page(page), /'=FORMULA\(\)/)
})

test('obvious credentials are removed from otherwise preserved support text', () => {
  const text = 'Please keep my message. password="do not export" api_key=key-test-value Bearer abcdefghijklmnopqrstuvwxyz'
  const cleaned = redactExportCredentials(text)
  assert.match(cleaned, /^Please keep my message/)
  assert.doesNotMatch(cleaned, /do not export|key-test-value|abcdefghijklmnopqrstuvwxyz/)
  assert.match(cleaned, /password=\[redacted\]/)
})
