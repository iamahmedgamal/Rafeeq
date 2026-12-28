// 28 Dec 2026: during a deploy, /data/transport-prices.index.json came back from the edge as an older copy - the three
// read-date fields were null while the committed file carried the corrected values - and the browser's
// cache: 'no-store' did not stop it. A URL that carries the build stamp cannot be answered with another build's file.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { versionedIndexUrl, TRANSPORT_INDEX_URL } from '../src/utils/transportIndexSource.js'

test('the index URL carries the build stamp', () => {
  assert.equal(versionedIndexUrl('/data/x.json', 'build-547'), '/data/x.json?v=build-547')
  assert.equal(versionedIndexUrl(TRANSPORT_INDEX_URL, 'b6836be6'), '/data/transport-prices.index.json?v=b6836be6')
})

test('the URL changes when the build changes, so one build cannot be served another build\'s file', () => {
  const a = versionedIndexUrl(TRANSPORT_INDEX_URL, '1a5e8f99')
  const b = versionedIndexUrl(TRANSPORT_INDEX_URL, 'b6836be6')
  assert.notEqual(a, b)
  assert.match(a, /\?v=1a5e8f99$/)
  assert.match(b, /\?v=b6836be6$/)
})

test('a build with no stamp still asks for the plain path rather than a broken query', () => {
  assert.equal(versionedIndexUrl('/data/x.json', ''), '/data/x.json')
  assert.equal(versionedIndexUrl('/data/x.json'), '/data/x.json')
})

test('the loader asks for the versioned URL by default, not the bare path', () => {
  const source = readFileSync('src/utils/transportIndexSource.js', 'utf8')
  const loader = source.slice(source.indexOf('export async function loadTransportIndex'))
  assert.match(loader.slice(0, 300), /url = versionedIndexUrl\(\)/, 'the loader default must be the versioned URL')
})
