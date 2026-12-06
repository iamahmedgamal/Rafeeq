import test from 'node:test'
import assert from 'node:assert/strict'
import { compareRelease, gateFails, parseVersion } from '../scripts/check-release-version.mjs'
test('version gate: only a manifest that answers and disagrees is a mismatch', () => {
  assert.equal(compareRelease({ version: '2.10.53', build: 388 }, { version: '2.10.55', build: 397 }).state, 'behind')
  assert.equal(compareRelease({ version: '2.10.55', build: 397 }, { version: '2.10.55', build: 397 }).state, 'current')
  assert.equal(compareRelease({ version: '2.10.56', build: 400 }, { version: '2.10.55', build: 397 }).state, 'ahead')
  assert.equal(compareRelease({ version: '2.10.53' }, null).state, 'unknown')
  assert.equal(compareRelease({ version: 'x' }, { version: '2.10.55' }).state, 'unknown')
  assert.deepEqual(parseVersion('v2.10.55'), [2, 10, 55])
})

// Added 06/12/2026 on the parent's ruling: the gate must fail when the page's download block and the
// published release disagree, not only when the site is behind. An ahead site is allowed only while
// the download block takes its version from the release manifest.
test('version gate: an ahead site fails unless the download block names the published release', () => {
  assert.equal(gateFails({ state: 'behind' }), true)
  assert.equal(gateFails({ state: 'current' }), false)
  assert.equal(gateFails({ state: 'unknown' }), false)
  assert.equal(gateFails({ state: 'ahead' }), false)
  assert.equal(gateFails({ state: 'ahead' }, 'version-json'), true)
})
