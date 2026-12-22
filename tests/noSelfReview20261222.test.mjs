// A reviewer holding the catalog or transit permission could accept their own submission and collect the points, the
// store balance and the badge for it. The rewards engine refuses that; these two paths did not (independent review, P1).
//
// The check is asserted where it sits, because both paths read and validate their document before they look at the
// author, and a fake store faithful enough to reach that point would be testing the fake.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('a reviewer cannot accept a suggestion they wrote', () => {
  const src = read('server/_suggestions.js')
  assert.match(src, /if \(isSafeId\(uid\) && staff\?\.uid && uid === String\(staff\.uid\)\) return \{ status: 403/)
  assert.ok(src.indexOf('staff?.uid && uid === String(staff.uid)') < src.indexOf('const award = accept'))
})

test('a reviewer cannot approve a transit route they raised', () => {
  const src = read('server/_transitModeration.js')
  assert.match(src, /if \(isSafeId\(author\) && staff\?\.uid && String\(author\) === String\(staff\.uid\)\) return \{ status: 403/)
  assert.ok(src.indexOf('staff?.uid && String(author)') < src.indexOf('const award = !route.pointsAwarded'))
})
