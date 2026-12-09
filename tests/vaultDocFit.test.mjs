// A scan too big for the cloud copy is squeezed until it fits, and if it still does not fit the screen says
// so at the moment it is added. What must never happen again is the old behaviour: the upload refused with
// reason 'too-large' and nobody was told anything, so the document sat on one phone and the account never
// had it. These checks pin the retry loop, the wording, and that the screen reads the result of the fit
// instead of ignoring a refusal.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fitForCloud, cloudRefusalNotice, FIT_NOTICE, FLUSH_DENIED_NOTICE, TOO_LARGE_NOTICE, FIT_STEPS } from '../src/utils/vaultDocFit.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const screen = read('../src/components/Vault.jsx')

// A sealer that produces a sealed row of a size we choose, so the loop can be walked without any crypto.
const sealOf = plain => ({ id: plain.id, createdAt: plain.createdAt, enc: { iv: 'aXY=', ct: 'x'.repeat(plain.bytes) } })
const doc = bytes => ({ id: 'v_1', createdAt: 1700000000000, bytes, images: ['p1'] })
// Each retry makes the pages a little smaller, the way the real re-encode does.
const reencode = (plain, step) => ({ ...plain, bytes: Math.round(plain.bytes * step.scale), retried: (plain.retried || 0) + 1 })

test('a document that already fits is uploaded as it is', async () => {
  const fit = await fitForCloud({ row: doc(400), seal: sealOf, reencode, limit: 1000 })
  assert.equal(fit.ok, true)
  assert.equal(fit.shrunk, false)
  assert.equal(fit.row.retried, undefined)
  assert.equal(fit.bytes <= 1000, true)
})

test('a document over the limit is re-encoded until it fits, and is reported as squeezed', async () => {
  const fit = await fitForCloud({ row: doc(1400), seal: sealOf, reencode, limit: 1000 })
  assert.equal(fit.ok, true)
  assert.equal(fit.shrunk, true)
  assert.equal(fit.row.retried >= 1, true)
  assert.equal(fit.bytes <= 1000, true)
})

test('a document that never fits is refused with too-large, after trying every step', async () => {
  const fit = await fitForCloud({ row: doc(400000), seal: sealOf, reencode, limit: 1000 })
  assert.equal(fit.ok, false)
  assert.equal(fit.reason, 'too-large')
  assert.equal(fit.shrunk, true)
  assert.equal(fit.row.retried, FIT_STEPS.length - 1)
})

test('a page that cannot be re-encoded leaves the document untouched', async () => {
  const fit = await fitForCloud({ row: doc(1400), seal: sealOf, reencode: () => null, limit: 1000 })
  assert.equal(fit.ok, false)
  assert.equal(fit.reason, 'too-large')
  assert.equal(fit.row.retried, undefined)
})

test('every refusal has words the person can act on, and only an opt-out has none', () => {
  assert.equal(cloudRefusalNotice('too-large'), TOO_LARGE_NOTICE)
  assert.match(TOO_LARGE_NOTICE, /أكبر من النسخة السحابية/)
  assert.match(FIT_NOTICE, /اتضغطت/)
  assert.equal(cloudRefusalNotice('off'), '')
  for (const reason of ['denied', 'conflict', 'unreachable', 'queued', 'not-signed-in', 'bad-lock', 'not-sealed', 'no-id', 'no-created-at', 'something-new']) {
    assert.equal(cloudRefusalNotice(reason).length > 0, true, `no words for ${reason}`)
  }
})

test('the screen fits the document before saving it, and says what happened to the copy', () => {
  const save = screen.split('const saveDocBody=')[1].split('const shareDoc=')[0]
  const fitAt = save.indexOf('fitForCloud(')
  const sealAt = save.indexOf('sealDoc(key,saved)')
  assert.equal(fitAt > 0, true, 'the save path does not fit the document')
  assert.equal(fitAt < save.indexOf('saveManagedDocument('), true, 'the fit runs after the document is saved')
  assert.equal(sealAt > 0, true, 'the save path does not seal the fitted document')
  assert.match(save, /setCloudNotice\(fit\.ok\?\(fit\.shrunk\?FIT_NOTICE:''\):cloudRefusalNotice\(fit\.reason\)\)/)
  assert.match(save, /if\(fit\.ok\)void pushVaultDoc\(/)
  assert.match(save, /setCloudNotice\(line\)/, 'a refusal from the upload is dropped without a word')
})

test('turning the copy on squeezes what it can and reports what it cannot', () => {
  const on = screen.split('const enableCloudCopy=')[1].split('const restoreLockFromCloud=')[0]
  assert.match(on, /fitForCloud\(/)
  assert.match(on, /reason==='too-large'/)
  assert.match(on, /setCloudNotice\(/)
  assert.equal(screen.includes('cloudNotice&&'), true, 'the notice is never rendered')
})

test('a refused queue flush is said out loud, not retried in silence', () => {
  // The queue retries itself, so a server refusal and a waiting-for-network queue look the same unless the
  // result is read. Every other producer of 'denied' on this screen already says something; this one did not.
  const unlock = screen.split('const unlockPinBody=')[1].split('const saveNewPinBody=')[0]
  assert.match(unlock, /flushCloudQueue\(\{[^}]*\}\)\.then\(/, 'the flush result is thrown away')
  assert.match(unlock, /reason==='denied'/, 'a refused flush is not noticed')
  assert.match(unlock, /setCloudNotice\(FLUSH_DENIED_NOTICE\)/, 'a refused flush is not shown')
  assert.equal(FLUSH_DENIED_NOTICE.length > 0, true)
  assert.match(FLUSH_DENIED_NOTICE, /محفوظة على التليفون/, 'it says where the documents are')
  assert.match(FLUSH_DENIED_NOTICE, /الحساب صاحب الخزنة/, 'and what to do about the account')
})

test('the ceiling itself was not raised', () => {
  const cloud = read('../src/utils/vaultCloud.js')
  assert.match(cloud, /MAX_CLOUD_DOC_BYTES = 700 \* 1024/)
})
