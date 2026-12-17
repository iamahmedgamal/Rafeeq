// 17 Dec: the deletion queue card said «بدون اسم» for a request whose record had no name and no email, so the
// person handling a deletion could not tell whose account it was. The card now falls back to the first eight
// characters of the uid — enough to identify the account on an admin screen, not a full identifier.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('src/admin/AdminDeletionQueue.jsx', 'utf8')
const line = src.slice(src.indexOf('const personLine'), src.indexOf('\n', src.indexOf('const personLine')))

test('the deletion card names the account before it gives up', () => {
  assert.match(line, /row\.name/, 'the name is still first')
  assert.match(line, /names\?\.get\(row\.uid\)/, 'a name read for this account is still used')
  assert.match(line, /row\.email \? row\.email\.split\('@'\)\[0\]/, 'the email local part is still the third fallback')
  assert.match(line, /row\.uid \? String\(row\.uid\)\.slice\(0, 8\)/, 'the uid fallback is eight characters')
  // «بدون اسم» must be the last resort, after the uid, not before it.
  const uidAt = line.indexOf('slice(0, 8)')
  const blankAt = line.indexOf('بدون اسم')
  assert.ok(uidAt > -1 && blankAt > uidAt, '«بدون اسم» still comes before the uid fallback')
})

test('eight characters is enough and no more', () => {
  const m = line.match(/slice\(0, (\d+)\)/)
  assert.ok(m, 'no slice length found')
  assert.equal(Number(m[1]), 8)
})
