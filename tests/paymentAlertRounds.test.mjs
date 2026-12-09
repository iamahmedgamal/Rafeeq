// A receipt that lands with nobody told.
//
// The first proof is announced from the submission. A proof that answers a needs-info round was not announced at
// all, so the owner learned about it only by opening the dashboard. Both now announce, and each proof carries its
// own message id: the first proof's id must not be reused (that hides the second receipt behind the first) and the
// write must not be conditional on the document being absent (that makes a retry refuse the whole commit, every
// owner's alert included).

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { notifyOwnersOfProof, PAYMENT_OWNER_EMAILS } from '../server/_paymentAlerts.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// A Firestore that answers the owner lookup with one user per owner address and records the commit.
function recorder () {
  const commits = []
  const fetcher = async (url, init = {}) => {
    if (String(url).includes(':runQuery')) {
      const body = JSON.parse(init.body)
      const email = body.structuredQuery.where.fieldFilter.value.stringValue
      return { ok: true, json: async () => [{ document: { name: `projects/p/databases/(default)/documents/users/${email}`, fields: { uid: { stringValue: email } } } }] }
    }
    if (String(url).includes(':commit')) {
      commits.push(JSON.parse(init.body))
      return { ok: true, json: async () => ({ writeResults: [] }) }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  return { commits, fetcher }
}

const alert = (fetcher, extra = {}) => notifyOwnersOfProof({
  base: 'https://fs.test', projectId: 'p', headers: {}, requestId: 'PAY-1',
  email: 'user@example.test', planLabel: 'شهري', amount: 34.99, currency: 'EGP', fetcher, ...extra
})

test('every owner is told, once per proof', async () => {
  const { commits, fetcher } = recorder()
  const result = await alert(fetcher)
  assert.deepEqual(result, { notified: PAYMENT_OWNER_EMAILS.length })
  const names = commits[0].writes.map(w => w.update.name)
  assert.equal(new Set(names).size, names.length, 'one message per owner, no duplicates in the commit')
})

test('a second proof on the same request gets its own message', async () => {
  const first = recorder()
  await alert(first.fetcher, { proofKey: 'roundA' })
  await alert(first.fetcher, { proofKey: 'roundB' })
  const idA = first.commits[0].writes[0].update.name
  const idB = first.commits[1].writes[0].update.name
  assert.notEqual(idA, idB, 'the second receipt is not filed under the first one')
  assert.match(idB, /_roundB$/)
})

test('a retry of the same proof overwrites its own message instead of failing the commit', async () => {
  const { commits, fetcher } = recorder()
  await alert(fetcher, { proofKey: 'roundA' })
  await alert(fetcher, { proofKey: 'roundA' })
  assert.equal(commits[0].writes[0].update.name, commits[1].writes[0].update.name, 'the same proof keeps one id')
  for (const write of commits[1].writes) {
    assert.equal(write.currentDocument, undefined, 'no exists:false: a retry must not be refused as an existing document')
  }
})

test('a proof answering a needs-info round announces itself after the reply is committed', () => {
  const source = read('../server/_paymentReply.js')
  const commit = source.indexOf('if(commit.ok)')
  const call = source.indexOf('notifyOwnersOfProof({')
  assert.notEqual(call, -1, 'the reply path announces the proof')
  assert.ok(call > commit, 'and only once the reply itself is committed')
  assert.ok(call < source.indexOf('return {status:200}'), 'before the success is returned')
  assert.match(source.slice(Math.max(0, call - 200), call), /if\(attachment\)/, 'only a receipt is a proof; a text answer is not announced as one')
  assert.match(source.slice(call, source.indexOf('proofKey', call) + 40), /proofKey:id\.slice/, 'keyed by the round, so each proof is its own message')
})
