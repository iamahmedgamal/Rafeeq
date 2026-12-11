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

test('there is no update screen left to be a dead end: the app never installs an update itself', () => {
  // 2026-12-11: the in-app APK install path is deleted, not gated (Google Play forbids an app installed from the
  // store from updating itself from outside it). So the question this test used to ask - can the blocking screen
  // leave someone with nowhere to go - has no screen to ask it about. What it pins now is that the path cannot
  // come back: no prompt, no install call, and no request to the release endpoint that used to feed them.
  const src = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const updater = fs.readFileSync(new URL('../src/utils/updater.js', import.meta.url), 'utf8')
  assert.ok(!src.includes("appUpdate.mode==='mandatory'"), 'no blocking update screen')
  assert.ok(!src.includes('downloadAndInstallApk'), 'no in-app install call')
  assert.ok(!src.includes('checkForAppUpdate'), 'and the app does not ask the release endpoint for an update')
  assert.ok(!/export (async )?function (downloadAndInstallApk|checkForAppUpdate)/.test(updater), 'the install path is gone from the updater')
  assert.ok(updater.includes('export function openPlayListing'), 'what is left only opens the store listing')
  assert.ok(!updater.includes('apkUrl'), 'and no caller can hand it a download URL')
})
