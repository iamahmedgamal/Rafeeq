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
  // 18 Dec: Muse's v3 dropped the «المشاركات في العينة» and «المدفوعات في العينة» tiles, so the guard pins the sample
  // tile that is still drawn: it names its state («غير متاحة») and never prints a dash.
  const line = admin.split('\n').find(l => l.includes('التذاكر في العينة'))
  assert.ok(line, 'the tickets sample tile is still drawn')
  assert.ok(!line.includes("'—'"), 'the tickets tile never prints a dash')
  assert.ok(line.includes("at('غير متاحة')"), 'an unread count is a named state, not a dash')
})
