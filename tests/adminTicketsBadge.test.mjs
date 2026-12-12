import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { navBadgeText } from '../src/admin/navBadge.js'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

// The sidebar badge counted the open tickets inside the newest TICKETS_PAGE rows, and only after the tickets tab had
// been opened, so it could print a number far below the queue. A badge is a claim: the owner's rule is that it shows
// the right number or none at all.
test('a counted number is printed as itself, and nothing is printed for zero', () => {
  assert.equal(navBadgeText(3), '3')
  assert.equal(navBadgeText(0), '')
  assert.equal(navBadgeText(null), '')
  assert.equal(navBadgeText(undefined), '')
  assert.equal(navBadgeText(false), '')
})

test('a source that knows only that work exists gets a dot, never a smaller number', () => {
  assert.equal(navBadgeText(true), '•')
})

test('the tickets entry passes a flag instead of its page count', () => {
  assert.match(admin, /\['tickets',`الدعم الفني`,'daily',can\(s,'tickets'\),d\.ticketsLoaded&&openCount>0\]/)
  assert.doesNotMatch(admin, /\['tickets',`الدعم الفني`,'daily',can\(s,'tickets'\),openCount\]/)
})
