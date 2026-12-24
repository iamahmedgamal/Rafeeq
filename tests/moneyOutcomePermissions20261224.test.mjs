// Money path review, item 2 (24 December 2026). Three outcomes were reachable by a role that should not decide them:
// a member holding only the settings box could reject a real payment request (and a rejection never reopens), a member
// holding payments could settle one as completed with no review at all, and settings could cancel a promo code a paying
// customer already holds. Reject, completed and cancelled move to the payments box, or to the owner.
//
// Each test fails on the code as it stood before the fix: the review path named both boxes, the action permission was a
// ternary inside api/promo.js, and `completed` was in the status list with no owner check.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const promo = read('api/promo.js')

test('the review path no longer accepts the settings box on its own', () => {
  assert.doesNotMatch(promo, /requireStaff\(req, \['payments', 'settings'\]\)/,
    'admin_review_payment still accepts settings alone, so a settings member can reject a real payment')
  assert.match(promo, /requireStaff\(req, permissionForAction\(action\)\)/,
    'the permission an action needs is not decided in one place')
  assert.doesNotMatch(promo, /requireStaff\(req, action === 'admin_update_payment' \? 'payments' : 'settings'\)/,
    'the old inline ternary is still deciding permissions')
})

test('rejecting, settling and cancelling a code all need the payments box', async () => {
  const { permissionForAction } = await import('../server/_moneyPermissions.js')
  assert.equal(permissionForAction('admin_review_payment'), 'payments', 'a reject is still a settings decision')
  assert.equal(permissionForAction('admin_update_payment'), 'payments', 'a status change is still a settings decision')
  assert.equal(permissionForAction('admin_update_code_status'), 'payments', 'cancelling a code is still a settings decision')
  assert.equal(permissionForAction('admin_update_pricing'), 'settings', 'a content action needs more than it should')
})

test('completed settles a payment without the review, so only the owner can set it', async () => {
  const { ownerOnlyStatus } = await import('../server/_moneyPermissions.js')
  assert.equal(ownerOnlyStatus('completed'), true, 'a member can still settle a request as completed')
  assert.equal(ownerOnlyStatus('refunded'), true)
  assert.equal(ownerOnlyStatus('activated'), true)
  assert.equal(ownerOnlyStatus('pending'), false, 'an ordinary status change became owner-only')
  assert.equal(ownerOnlyStatus('needs_info'), false)
  // And the handler asks that question instead of carrying its own two-value list.
  assert.match(promo, /ownerOnlyStatus\(newStatus\)/, 'the handler does not ask the shared question')
  assert.match(promo, /code: 'owner_only_settle'/, 'settling a request does not answer with its own code')
})
