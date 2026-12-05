import test from 'node:test'
import assert from 'node:assert/strict'
import { decideUpdateUi, settleOfferedBuild } from '../src/utils/releases.js'

test('a build already offered is never offered again, accepted or dismissed', () => {
  assert.equal(decideUpdateUi({ currentBuild: 390, remote: { build: 391 }, dismissedBuild: 391 }), 'none')
  assert.equal(decideUpdateUi({ currentBuild: 390, remote: { build: 391 }, dismissedBuild: 0 }), 'optional')
})
test('the installed build decides: current or newer installs get no prompt', () => {
  assert.equal(decideUpdateUi({ currentBuild: 391, remote: { build: 391 }, dismissedBuild: 0 }), 'none')
  assert.equal(decideUpdateUi({ currentBuild: 392, remote: { build: 391 }, dismissedBuild: 0 }), 'none')
})
test('a strictly newer build clears the remembered one, an equal or older one keeps it', () => {
  assert.equal(settleOfferedBuild(391, 392), 0)
  assert.equal(settleOfferedBuild(391, 391), 391)
  assert.equal(settleOfferedBuild(391, 390), 391)
  assert.equal(settleOfferedBuild(undefined, 391), 0)
  assert.equal(decideUpdateUi({ currentBuild: 391, remote: { build: 392 }, dismissedBuild: settleOfferedBuild(391, 392) }), 'optional')
})
