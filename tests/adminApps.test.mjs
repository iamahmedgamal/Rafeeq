import test from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_APPS, readAdminApp, saveAdminApp } from '../src/admin/adminApps.js'

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }
test('defaults to Rafeeq and ignores unknown or not-ready apps', () => {
  const st = mem()
  assert.equal(readAdminApp(st).id, 'rafeeq')
  assert.equal(saveAdminApp('nope', st), false)
  assert.equal(saveAdminApp('rafeeq', st), true)
  assert.equal(readAdminApp(st).id, 'rafeeq')
  assert.ok(ADMIN_APPS.every(a => a.id && a.name))
})
