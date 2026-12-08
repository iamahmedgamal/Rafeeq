import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The updater reads /version.json and the dashboard reads /build-info.json to learn which build is live. If the edge
// stores either one, the answer lags the deploy and the update looks like it never happened.
test('the two build manifests are served no-store', () => {
  const headers = fs.readFileSync('public/_headers', 'utf8')
  for (const path of ['/version.json', '/build-info.json']) {
    const block = headers.split(/\n(?=\/)/).find(section => section.trim().startsWith(path))
    assert.ok(block, 'no header block for ' + path)
    assert.match(block, /cache-control:\s*no-store/i, path + ' must be no-store')
  }
})
