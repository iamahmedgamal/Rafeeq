import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'

test('website accepts secure absolute download addresses and rejects unsafe settings', () => {
  assert.equal(isValidHttpsUrl('https://github.com/example/releases/latest/download/app.apk'), true)
  assert.equal(isValidHttpsUrl('https://play.google.com/store/apps/details?id=eg.rafeeq.app'), true)
  for (const invalid of [null, {}, '', '/app.apk', 'javascript:noop()', 'http://example.test/app.apk', 'https://user:pass@example.test/app.apk']) {
    assert.equal(isValidHttpsUrl(invalid), false)
  }
})
