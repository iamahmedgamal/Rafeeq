import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('website settings save is not gated on any text field being filled', () => {
  const button = admin.match(/onClick=\{saveWebsiteSettings\} disabled=\{([^}]*)\}/)
  assert.ok(button, 'save website settings button exists')
  assert.equal(button[1], 'saving||staticLoading||!settingsReady')
})

test('section toggles are part of the website settings save keys', () => {
  for (const key of ['landingShowMockups', 'landingShowFaq', 'landingShowSupport']) {
    assert.ok(admin.includes(`'${key}'`), `${key} in save keys`)
  }
})
