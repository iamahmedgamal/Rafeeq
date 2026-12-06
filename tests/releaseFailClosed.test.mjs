import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { MIN_SUPPORTED_FALLBACK, UPDATE_FALLBACK_URL, decideUpdateUi } from '../src/utils/releases.js'

// The gate was a prompt with two holes: the settings read failed open (`.catch(()=>{})` left an empty config) and
// the update effect returned early when the release manifest was unreachable. So an old build could sail past a
// "mandatory" release on nothing worse than a bad connection. The floor is now baked into the app.
test('an unreadable config still forces an old build to update', () => {
  assert.equal(MIN_SUPPORTED_FALLBACK, 398)
  assert.equal(decideUpdateUi({ currentBuild: 397, remote: { build: 398 }, cfg: {}, configRead: false }), 'mandatory')
})

test('a failed release manifest does not remove the prompt', () => {
  assert.equal(decideUpdateUi({ currentBuild: 397, remote: null, cfg: {}, configRead: false }), 'mandatory')
})

test('the floor does not block the build it names, or anything newer', () => {
  assert.equal(decideUpdateUi({ currentBuild: 398, remote: null, cfg: {}, configRead: false }), 'none')
  assert.equal(decideUpdateUi({ currentBuild: 399, remote: null, cfg: {}, configRead: false }), 'none')
})

test('a readable config with the same minimum behaves exactly as before', () => {
  assert.equal(decideUpdateUi({
    currentBuild: 397, remote: { build: 398 }, cfg: { minSupportedBuild: 398, updateMode: 'optional' }, configRead: true
  }), 'mandatory')
  assert.equal(decideUpdateUi({
    currentBuild: 398, remote: { build: 398 }, cfg: { minSupportedBuild: 398, updateMode: 'optional' }, configRead: true
  }), 'none')
})

test('the blocking screen is never a dead end', () => {
  const src = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.equal(UPDATE_FALLBACK_URL, 'https://rafeeq-eg.pages.dev/install')
  assert.ok(src.includes('if(!appUpdate?.apkUrl){openUpdateInBrowser(UPDATE_FALLBACK_URL);return}'),
    'with no APK link the button opens the install page')
  assert.ok(!src.includes('if(!remoteVersion){setAppUpdate(null);return}'),
    'the manifest no longer gates the prompt')
})
