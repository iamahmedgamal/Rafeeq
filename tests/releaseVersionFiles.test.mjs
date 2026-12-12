import test from 'node:test'
import assert from 'node:assert/strict'
import { versionFiles } from '../scripts/write-release-version.mjs'

const files = () => ({
  versionJson: { version: '2.10.56', build: 398, apkUrl: 'https://example/rafeeq.apk', bundleUrl: '', notes: '' },
  packageJson: { name: 'rafeeq', version: '2.10.56' },
  sw: "const APP_CACHE = 'rafeeq-v2_398-app'\n// Previous app cache purged on activate: rafeeq-v2_405-app\nconst LEGACY_APP_CACHES = ['rafeeq-v2_405-app']\n",
})

test('the publishing build writes its own number into the three files that carry one', () => {
  const out = versionFiles({ version: '2.10.57', build: 399 }, files())
  assert.equal(JSON.parse(out.versionJson).version, '2.10.57')
  assert.equal(JSON.parse(out.versionJson).build, 399)
  assert.equal(JSON.parse(out.versionJson).apkUrl, 'https://example/rafeeq.apk', 'the rest of the file is untouched')
  assert.equal(JSON.parse(out.packageJson).version, '2.10.57')
  assert.equal(JSON.parse(out.packageJson).name, 'rafeeq')
  assert.match(out.sw, /const APP_CACHE = 'rafeeq-v2_399-app'/)
})

test('the cache that was live stays in the purge list, or every install keeps the old bundle', () => {
  const out = versionFiles({ version: '2.10.57', build: 399 }, files())
  assert.match(out.sw, /const LEGACY_APP_CACHES = \['rafeeq-v2_398-app', 'rafeeq-v2_405-app'\]/)
})

test('a plan without a real number is refused rather than written', () => {
  assert.throws(() => versionFiles({ version: '2.11', build: 400 }, files()), /semver/)
  assert.throws(() => versionFiles({ version: '2.11.0', build: 0 }, files()), /positive build/)
  assert.throws(() => versionFiles({ version: '2.11.0', build: 1.5 }, files()), /positive build/)
})

test('a service worker without a cache name is a hard stop', () => {
  const broken = { ...files(), sw: '// no cache name here\n' }
  assert.throws(() => versionFiles({ version: '2.10.57', build: 399 }, broken), /APP_CACHE/)
})
