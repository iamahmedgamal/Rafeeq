import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readPackDocuments, writePrecondition, createFirestoreAccess } from '../server/_packs.js'

// Two P0s from the independent review of 25 Dec 2026, fixed on 26 Dec:
//  W01 - a failed read was answered like an absent document, so a Firestore outage dropped the class from the manifest
//        and the response was 200. The outage reached every device as "this pack does not exist".
//  W02 - `writeDoc` wrote with no precondition, so two concurrent publishes both wrote and the second erased the first
//        with a manifest built from a state that no longer existed. Silent data loss.

const kinds = ['appContent', 'cardTemplates']

function accessOf(answers) {
  return {
    readDoc: async (path) => {
      const kind = path.split('/').pop()
      const answer = answers[kind]
      if (answer instanceof Error) throw answer
      return answer === undefined ? { ok: false, status: 404 } : answer
    }
  }
}

test('a settings document that could not be read stops the publish instead of deleting the class', async () => {
  const out = await readPackDocuments(accessOf({ appContent: { ok: false, status: 500 } }), kinds)
  assert.equal(out.failed, true, 'a 500 was answered as "no document", which is how a class disappears from the manifest')
})

test('a settings document that is genuinely not there is still a publish without it', async () => {
  const out = await readPackDocuments(accessOf({ appContent: { ok: true, status: 200, data: { a: 1 } } }), kinds)
  assert.equal(out.failed, false, 'a 404 is an absence, not an outage')
  assert.deepEqual(out.documents, { appContent: { a: 1 } }, 'the documents that were read are kept')
})

test('a read that throws is a failure, not an empty document', async () => {
  const out = await readPackDocuments(accessOf({ appContent: new Error('timeout') }), kinds)
  assert.equal(out.failed, true, 'a thrown read must refuse the publish, not publish without the document')
})

test('a write quotes the version it read, so a lost race fails instead of erasing the winner', () => {
  assert.equal(writePrecondition({ ok: true, status: 200, updateTime: '2026-12-26T08:00:00.000000Z' }), '2026-12-26T08:00:00.000000Z')
  assert.equal(writePrecondition({ ok: false, status: 404 }), null, 'a document that was not there must be created, not replaced')
  assert.equal(writePrecondition(undefined), undefined)
})

test('the adapter sends the precondition Firestore understands, and reports a precondition failure as a conflict', async () => {
  const seen = []
  const sa = { project_id: 'p' }
  const make = (status) => createFirestoreAccess(sa, {
    accessToken: () => 'token',
    fetchImpl: async (url) => { seen.push(url); return { ok: status < 400, status, json: async () => ({}) } }
  })
  await make(200).writeDoc('settings/packs', { a: 1 }, { updateTime: '2026-12-26T08:00:00.000000Z' })
  assert.match(seen[0], /currentDocument\.updateTime=2026-12-26T08%3A00%3A00\.000000Z$/, 'the version that was read is not quoted back')
  await make(200).writeDoc('settings/packs', { a: 1 }, { updateTime: null })
  assert.match(seen[1], /currentDocument\.exists=false$/, 'a create is not marked as a create')
  await make(200).writeDoc('settings/packs', { a: 1 })
  assert.doesNotMatch(seen[2], /currentDocument/, 'a caller with no read still writes without a precondition')
  const lost = await make(400).writeDoc('settings/packs', { a: 1 }, { updateTime: '2026-12-26T08:00:00.000000Z' })
  assert.equal(lost.conflict, true, 'a refused precondition must be reported as a conflict, not as a plain write failure')
})

// The wiring, not only the pieces: the publish path has to refuse on a failed read and quote the version it read.
test('the publish path uses both, so the pieces cannot be bypassed', () => {
  const script = readFileSync(new URL('../server/_packs.js', import.meta.url), 'utf8')
  assert.match(script, /const documentsRead = await readPackDocuments\(access, scope\)/)
  assert.match(script, /if \(documentsRead\.failed\) return readFailure\(res\)/)
  assert.match(script, /access\.writeDoc\(write\.path, write\.data, \{ updateTime: writePrecondition\(current\) \}\)/)
  assert.match(script, /if \(result && result\.conflict\) return res\.status\(409\)/)
})
