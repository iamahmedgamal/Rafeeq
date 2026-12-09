import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { usersEmptyCopy } from '../src/admin/usersEmptyState.js'
import { PROVIDER_LABELS, providerOf } from '../src/admin/analytics.js'

test('with no filter the table keeps the plain empty state', () => {
  assert.equal(usersEmptyCopy({ prov: 'all', seg: 'all', search: '', loaded: 50, total: 709 }), null)
  assert.equal(usersEmptyCopy({ prov: 'all', seg: 'all', search: '   ', loaded: 0, total: null }), null)
  assert.equal(usersEmptyCopy(), null)
})

test('a filter that matched nothing names the page it ran on, not «no data»', () => {
  const c = usersEmptyCopy({ prov: 'google.com', seg: 'all', search: '', loaded: 50, total: 709 })
  assert.match(c.title, /مفيش صف مطابق/)
  assert.ok(!/لا توجد بيانات بعد/.test(c.title + c.body), 'must not claim the database is empty')
  assert.match(c.body, /50/)
  assert.match(c.body, /709/)
  assert.match(c.body, /حمّل 50 كمان/)
})

test('a search or a segment counts as a filter too', () => {
  assert.ok(usersEmptyCopy({ prov: 'all', seg: 'pro', search: '', loaded: 50, total: 709 }))
  assert.ok(usersEmptyCopy({ prov: 'all', seg: 'all', search: 'ahmed', loaded: 50, total: 709 }))
})

test('an unknown total is left out instead of printed as a dash', () => {
  const c = usersEmptyCopy({ prov: 'google.com', seg: 'all', search: '', loaded: 50, total: null })
  assert.ok(!c.body.includes('—'), 'no placeholder for an unknown total: ' + c.body)
  assert.ok(!c.body.includes('من'), 'no «of what» when the total is unknown: ' + c.body)
})

test('the provider badge reads the resolver, so a doc without the field says «غير معروف»', () => {
  const src = fs.readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')
  assert.ok(!/PROVIDER_LABELS\[r\.provider\]/.test(src), 'the badge must not read the raw provider field')
  assert.match(src, /PROVIDER_LABELS\[providerOf\(r\)\]/)
  assert.equal(PROVIDER_LABELS[providerOf({})], 'غير معروف')
  assert.equal(PROVIDER_LABELS[providerOf({ provider: 'google.com' })], 'Google')
})
