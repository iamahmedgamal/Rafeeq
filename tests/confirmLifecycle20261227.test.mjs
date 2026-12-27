import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmAction, mountConfirmHost } from '../src/admin/confirmHost.js'

test('a second request cannot replace the visible confirmation or reuse its click', { timeout: 1000 }, async () => {
  let current
  const off = mountConfirmHost(value => { current = value })
  try {
    const first = confirmAction('first')
    const shown = current
    assert.equal(await confirmAction('overlap'), false)
    assert.equal(current, shown)
    shown.settle(true)
    assert.equal(await first, true)
    assert.equal(current, null)
    const next = confirmAction('next')
    shown.settle(true)
    assert.equal(current.options.message, 'next')
    current.settle(false)
    assert.equal(await next, false)
  } finally { off() }
})

test('unmount cancels pending work and ignores stale clicks', { timeout: 1000 }, async () => {
  let current
  const off = mountConfirmHost(value => { current = value })
  const result = confirmAction('pending')
  const stale = current
  off()
  stale.settle(true)
  assert.equal(await result, false)
  assert.equal(current, null)
})
