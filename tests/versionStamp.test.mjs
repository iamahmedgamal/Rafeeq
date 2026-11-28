import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('web build stamp follows the Play build env, not package.json', () => {
  const cfg = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.ok(cfg.includes('process.env.PLAY_VERSION_NAME') && cfg.includes('process.env.PLAY_VERSION_CODE'))
  const fb = fs.readFileSync(new URL('../src/firebase.js', import.meta.url), 'utf8')
  assert.ok(fb.includes('installedAppVersion') && !fb.includes('appVersion:APP_VERSION'))
})
