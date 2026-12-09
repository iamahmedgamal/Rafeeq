// A member who answers a completion request has sent money and is waiting. Two things used to go wrong there:
//
// 1. The reply path never told the owners. The request moved to processing and sat there until somebody
//    happened to open the dashboard, so the person who had paid heard nothing.
// 2. The owner message was keyed on the request alone, with `exists: false`. A second round on the same request
//    therefore collided on the same document id, the whole commit failed, and every owner lost that alert.
//
// These run the real functions against a fake Firestore, so the ids and the writes are the ones production makes.

import test from 'node:test'
import assert from 'node:assert/strict'
import { notifyOwnersOfProof, PAYMENT_OWNER_EMAILS } from '../server/_paymentAlerts.js'
import { submitPaymentReply } from '../server/_paymentReply.js'

const base = 'https://firestore.test/v1/projects/rafeeq/databases/(default)/documents'
const root = 'projects/rafeeq/databases/(default)/documents'
const headers = { Authorization: 'Bearer owner' }

const commitBodies = []
function fakeFetch(handlers) {
  return async (url, options = {}) => {
    const target = String(url)
    const body = options.body ? JSON.parse(options.body) : null
    if (target.endsWith(':runQuery')) return handlers.runQuery(options)
    if (target.endsWith(':commit')) {
      commitBodies.push(body)
      return handlers.commit(body)
    }
    if (target.includes('?')) return handlers.patch(target, body)
    if (target.includes('/paymentRequests/')) return handlers.read()
    throw new Error('unexpected request in this test: ' + target)
  }
}

const ok = (payload = {}) => ({ ok: true, status: 200, json: async () => payload })
const conflict = () => ({ ok: false, status: 409, json: async () => ({ error: { status: 'ALREADY_EXISTS' } }) })

// One account per owner address, the way the email lookup answers in production.
const ownersFor = map => ({
  runQuery: async options => {
    const email = JSON.parse(options.body).structuredQuery.where.fieldFilter.value.stringValue
    const uid = map[email]
    return ok(uid ? [{ document: { name: 'projects/rafeeq/databases/(default)/documents/users/' + uid, fields: { uid: { stringValue: uid } } } }] : [])
  }
})
const owners = ownersFor({ [PAYMENT_OWNER_EMAILS[0]]: 'owner_1', [PAYMENT_OWNER_EMAILS[1]]: 'owner_2', [PAYMENT_OWNER_EMAILS[2]]: 'owner_3' })

const messageIds = body => (body?.writes || [])
  .map(write => Object.keys(write)[0] === 'update' ? String(write.update.name) : '')
  .filter(name => name.includes('/messages/'))

test('a completion reply tells the owners, and says it is a completion rather than a new payment', async () => {
  const realFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = fakeFetch({
    runQuery: owners.runQuery,
    commit: async body => { calls.push(body); return ok() },
    patch: async () => ok(),
    read: async () => ok({
      name: `${root}/paymentRequests/REQ-9`, updateTime: '2026-12-09T10:00:00.000Z',
      fields: {
        uid: { stringValue: 'user_1' }, status: { stringValue: 'needs_info' }, infoRequestId: { stringValue: 'round-2' },
        delivered: { booleanValue: false }, replies: { arrayValue: {} },
        email: { stringValue: 'one@example.test' }, plan: { stringValue: 'شهري' },
        amount: { integerValue: '39' }, currency: { stringValue: 'EGP' }
      }
    })
  })
  try {
    const result = await submitPaymentReply({
      base, root, headers, uid: 'user_1',
      body: { requestId: 'REQ-9', round: 'round-2', text: 'بعت الإيصال تاني', attachment: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==' }
    })
    assert.equal(result.status, 200, JSON.stringify(result))

    const alertCommit = calls.find(body => messageIds(body).length > 0)
    assert.ok(alertCommit, 'the reply sent an owner alert')
    const ids = messageIds(alertCommit)
    assert.equal(ids.length, 3, 'one message per owner')
    for (const id of ids) assert.match(id, /payment_proof_REQ-9_round-2_owner_/, 'the round is part of the id: ' + id)
    const fields = alertCommit.writes.map(write => write.update.fields)
    assert.ok(fields.every(field => String(field.title.stringValue).includes('استكمال')), 'the owner is told it is a completion')
    assert.ok(fields.every(field => String(field.body.stringValue).includes('REQ-9')), 'and which request')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a second round cannot collide with the first one and silence every owner', async () => {
  const ids = async round => {
    const seen = []
    await notifyOwnersOfProof({
      base, projectId: 'rafeeq', headers, requestId: 'REQ-9', round, kind: 'reply',
      email: 'one@example.test', planLabel: 'شهري', amount: 39, currency: 'EGP',
      fetcher: fakeFetch({ runQuery: owners.runQuery, commit: async body => { seen.push(...messageIds(body)); return ok() }, patch: async () => ok(), read: async () => ok() })
    })
    return seen
  }
  const first = await ids('round-2')
  const second = await ids('round-3')
  assert.equal(first.length, 3)
  assert.equal(second.length, 3)
  assert.deepEqual(first.filter(id => second.includes(id)), [], 'no id is reused across rounds')
})

test('one message that already exists does not take the other owners down with it', async () => {
  let attempt = 0
  const committed = []
  const notified = await notifyOwnersOfProof({
    base, projectId: 'rafeeq', headers, requestId: 'REQ-9', round: 'round-2', kind: 'reply',
    email: 'one@example.test', planLabel: 'شهري', amount: 39, currency: 'EGP',
    fetcher: fakeFetch({
      runQuery: owners.runQuery,
      commit: async body => {
        attempt += 1
        // The batch fails the way a duplicate id fails it; the single retries after it succeed.
        if (attempt === 1) return conflict()
        committed.push(...messageIds(body))
        return ok()
      },
      patch: async () => ok(),
      read: async () => ok()
    })
  })
  assert.equal(notified.notified, 3, 'every owner is still told')
  assert.equal(committed.length, 3, 'and each message was retried on its own')
})

test('the request records whether the reply alert reached anyone', async () => {
  const realFetch = globalThis.fetch
  let patched = null
  globalThis.fetch = fakeFetch({
    runQuery: owners.runQuery,
    commit: async () => ok(),
    patch: async (target, body) => { if (target.includes('alertedCount')) patched = body; return ok() },
    read: async () => ok({
      name: `${root}/paymentRequests/REQ-9`, updateTime: '2026-12-09T10:00:00.000Z',
      fields: {
        uid: { stringValue: 'user_1' }, status: { stringValue: 'needs_info' }, infoRequestId: { stringValue: 'round-2' },
        delivered: { booleanValue: false }, replies: { arrayValue: {} },
        email: { stringValue: 'one@example.test' }, plan: { stringValue: 'شهري' },
        amount: { integerValue: '39' }, currency: { stringValue: 'EGP' }
      }
    })
  })
  try {
    await submitPaymentReply({ base, root, headers, uid: 'user_1', body: { requestId: 'REQ-9', round: 'round-2', text: 'تم' } })
    assert.ok(patched, 'the alert outcome is written back to the request')
    assert.equal(patched.fields.alertedCount.integerValue, '3', 'three owners were told')
    assert.ok(patched.fields.alertedAt.stringValue, 'and when')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('two owner addresses that resolve to one account produce one message, not a commit that fails', async () => {
  const shared = { [PAYMENT_OWNER_EMAILS[0]]: 'owner_1', [PAYMENT_OWNER_EMAILS[1]]: 'owner_1', [PAYMENT_OWNER_EMAILS[2]]: 'owner_3' }
  const seen = []
  const result = await notifyOwnersOfProof({
    base, projectId: 'rafeeq', headers, requestId: 'REQ-9', round: 'round-2', kind: 'reply',
    email: 'one@example.test', planLabel: 'شهري', amount: 39, currency: 'EGP',
    fetcher: fakeFetch({ ...ownersFor(shared), commit: async body => { seen.push(...messageIds(body)); return ok() }, patch: async () => ok(), read: async () => ok() })
  })
  assert.equal(result.notified, 2, 'two accounts, two messages')
  assert.equal(new Set(seen).size, seen.length, 'no document is written twice')
})

test('the owners the alert goes to are the three that can approve', () => {
  assert.deepEqual(PAYMENT_OWNER_EMAILS, ['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com', 'ahmedgamalhq@gmail.com'])
})
