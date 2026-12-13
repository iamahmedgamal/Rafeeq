import test from 'node:test'
import assert from 'node:assert/strict'
import { writesAllowed, isProductionHost, isLocalHost, PRODUCTION_HOSTS } from '../src/previewReadonly.js'

test('the production console writes', () => {
  for (const host of PRODUCTION_HOSTS) assert.equal(writesAllowed({ host }), true)
  assert.equal(writesAllowed({ host: 'IJIMMY.PAGES.DEV' }), true)
})

test('a branch preview of the same project is read-only', () => {
  assert.equal(writesAllowed({ host: 'site-mushaf-reader-first.ijimmy.pages.dev' }), false)
  assert.equal(writesAllowed({ host: 'abc123.ijimmy.pages.dev' }), false)
  assert.equal(writesAllowed({ host: 'site-mushaf-reader-first.rafeeq-panel.pages.dev' }), false)
})

test('local is writable only against the emulator', () => {
  assert.equal(writesAllowed({ host: 'localhost', emulators: '1' }), true)
  assert.equal(writesAllowed({ host: '127.0.0.1', emulators: '1' }), true)
  assert.equal(writesAllowed({ host: 'localhost' }), false)
  assert.equal(writesAllowed({ host: 'localhost', emulators: '' }), false)
})

test('an unknown host, an empty host or a missing one is read-only', () => {
  assert.equal(writesAllowed({ host: 'staging.example.com' }), false)
  assert.equal(writesAllowed({ host: '' }), false)
  assert.equal(writesAllowed({}), false)
  assert.equal(writesAllowed(), false)
})

test('the forced flag wins everywhere, including production', () => {
  assert.equal(writesAllowed({ host: 'ijimmy.pages.dev', forcedReadonly: '1' }), false)
  assert.equal(writesAllowed({ host: 'localhost', emulators: '1', forcedReadonly: '1' }), false)
})

test('host helpers do not treat a lookalike as production', () => {
  assert.equal(isProductionHost('ijimmy.pages.dev.evil.test'), false)
  assert.equal(isProductionHost('notijimmy.pages.dev'), false)
  assert.equal(isLocalHost('localhost.evil.test'), false)
})
