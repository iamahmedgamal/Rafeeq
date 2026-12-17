import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fmtHeadline } from '../src/admin/homeHeadline.js'

// Second independent review (17 Dec): unread dashboard numbers say «لسه», never a dash.
// Date/empty-cell dashes are a different thing and stay.
test('fmtHeadline names an unread count', () => {
  assert.equal(fmtHeadline(null), 'لسه')
  assert.equal(fmtHeadline(undefined), 'لسه')
  assert.equal(fmtHeadline(1234), '1,234')
})
test('no unread-count dash remains in the reviewed dashboard surfaces', () => {
  const growth = fs.readFileSync('src/admin/AdminGrowth.jsx', 'utf8')
  const users = fs.readFileSync('src/admin/AdminUsers.jsx', 'utf8')
  const admin = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(!growth.includes("{ledger===null?'—':"))
  assert.ok(!users.includes("sourceMessage(d.sources?.subsCount) || '—'"))
  for (const label of ['المشاركات في العينة', 'المدفوعات في العينة', 'التذاكر في العينة']) {
    const line = admin.split('\n').find(l => l.includes(label))
    assert.ok(line && line.includes("'لسه'") && !line.includes("'—'"), label)
  }
})
