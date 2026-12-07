import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('web build stamp follows the Play build env, not package.json', () => {
  const cfg = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.ok(cfg.includes('process.env.PLAY_VERSION_NAME') && cfg.includes('process.env.PLAY_VERSION_CODE'))
  const fb = fs.readFileSync(new URL('../src/firebase.js', import.meta.url), 'utf8')
  assert.ok(fb.includes('installedAppVersion') && !fb.includes('appVersion:APP_VERSION'))
})

test('Android release workflow stamps the APK web bundle with the planned version and build from its checked-out commit', () => {
  const cfg = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  const workflow = fs.readFileSync(new URL('../.github/workflows/android-apk.yml', import.meta.url), 'utf8')
  assert.match(cfg, /VITE_ANDROID_RELEASE_VERSION/)
  assert.match(cfg, /VITE_ANDROID_RELEASE_BUILD/)
  assert.match(cfg, /build-info\.json/)
  assert.match(workflow, /VITE_ANDROID_RELEASE_VERSION: \$\{\{ steps\.plan\.outputs\.version \}\}/)
  assert.match(workflow, /VITE_ANDROID_RELEASE_BUILD: \$\{\{ steps\.plan\.outputs\.build \}\}/)
})
