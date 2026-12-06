import test from 'node:test'
import assert from 'node:assert/strict'
import { compareRelease, parseVersion } from '../scripts/check-release-version.mjs'
test('version gate: only a manifest that answers and disagrees is a mismatch', () => {
  assert.equal(compareRelease({ version: '2.10.53', build: 388 }, { version: '2.10.55', build: 397 }).state, 'behind')
  assert.equal(compareRelease({ version: '2.10.55', build: 397 }, { version: '2.10.55', build: 397 }).state, 'current')
  assert.equal(compareRelease({ version: '2.10.56', build: 400 }, { version: '2.10.55', build: 397 }).state, 'ahead')
  assert.equal(compareRelease({ version: '2.10.53' }, null).state, 'unknown')
  assert.equal(compareRelease({ version: 'x' }, { version: '2.10.55' }).state, 'unknown')
  assert.deepEqual(parseVersion('v2.10.55'), [2, 10, 55])
})
