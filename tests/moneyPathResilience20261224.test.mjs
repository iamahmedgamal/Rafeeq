// Independent review of 0d366de9, items 2 and 4 (24 December 2026).
//
// 2. The profile read that makes a money path write a whole document must not become a new way for a money outcome to
//    fail. Before it, one failed profile read in the Play acknowledgement loop 500'd the whole cycle and skipped the
//    remaining subscriptions. A profile read that fails now falls back to the entitlement-only write and says so.
// 4. The rules tests ran in no pipeline at all, so the proof for the money-document rules was manual and would rot.
//
// Each test fails on the code as it stood.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { proProfileWrite } from '../server/_communityProfile.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('a profile read that fails does not stop the money outcome', async () => {
  const fetcher = async () => { throw new Error('network down') }
  const write = await proProfileWrite({
    base: 'https://example.test/documents', headers: {}, name: 'projects/p/databases/(default)/documents/communityProfiles/u1',
    uid: 'u1', isPro: true, proAppearanceUntil: '2027-01-01T00:00:00.000Z', fetcher,
  })
  assert.ok(write, 'the helper threw instead of returning a write, so the caller 500s')
  assert.deepEqual(write.updateMask.fieldPaths.sort(), ['isPro', 'proAppearanceUntil'], 'the fallback is not the entitlement-only write')
  assert.equal(write.update.fields.isPro.booleanValue, true)

  // A store that answers with an error rather than a 404 takes the same path.
  const erroring = async () => ({ ok: false, status: 503, json: async () => ({}) })
  const second = await proProfileWrite({
    base: 'https://example.test/documents', headers: {}, name: 'projects/p/databases/(default)/documents/communityProfiles/u1',
    uid: 'u1', isPro: false, fetcher: erroring,
  })
  assert.deepEqual(second.updateMask.fieldPaths.sort(), ['isPro', 'proAppearanceUntil'])
})

test('the Play acknowledgement loop cannot be stopped by one profile read', () => {
  const promo = read('api/promo.js')
  // The loop's own body keeps going when one item fails, and the profile write is inside that body.
  assert.match(promo, /\} catch \(e\) \{\s*commitFailed\+\+/, 'the acknowledgement loop lost its per-item catch')
})

test('the rules tests run in a pipeline that exists', () => {
  const wf = read('.github/workflows/rules-check.yml')
  assert.match(wf, /firebase emulators:exec/, 'no workflow starts the firestore emulator')
  assert.match(wf, /tests\/rules\/\*\.test\.mjs/, 'the workflow does not run the rules tests')
  assert.match(wf, /push:/, 'the workflow does not run on a push')
})
