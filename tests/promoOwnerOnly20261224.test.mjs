// Pausing or cancelling a promo code is the owner's decision, and the screen says so.
//
// A live code is up to 365 days of Pro. The money-path review of 24 December 2026 moved the reads to the payments box
// and the cancel to the payments box too; this round puts the cancel back in the owner's hands alone, because it takes
// an entitlement away from a customer who already paid for it, and stops the screen from offering a button the server
// will refuse. Both halves are pinned here: the authority in the API, and the two buttons on the row.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ownerOnlyAction, permissionForAction } from '../server/_moneyPermissions.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the code-status action is the payments box and the owner on top of it', () => {
  assert.equal(permissionForAction('admin_update_code_status'), 'payments', 'the box that answers first is still payments')
  assert.equal(ownerOnlyAction('admin_update_code_status'), true)
  assert.equal(ownerOnlyAction('admin_review_payment'), false, 'approving a transfer stays a payments decision')
})

test('the API refuses a non-owner before it touches the code', () => {
  const api = read('api/promo.js')
  const block = api.slice(api.indexOf("if (action === 'admin_update_code_status')"), api.indexOf("if (action === 'admin_create')"))
  assert.ok(block, 'the code-status block is gone')
  assert.match(block, /ownerOnlyAction\(action\) && staff\.role !== 'owner'/, 'the owner gate is missing')
  assert.match(block, /status\(403\)/)
  assert.match(block, /code: 'owner_only_code_status'/)
  const gate = block.indexOf('ownerOnlyAction(action)')
  const work = block.indexOf('updatePromoStatus(')
  assert.ok(gate > -1 && work > gate, 'the gate runs after the write instead of before it')
})

test('the screen offers the two buttons to the owner only', () => {
  const screen = read('src/AdminPromos.jsx')
  assert.match(screen, /\{canApprove&&!c\.revoked&&<button[^]*?toggleFlag\(c, 'paused'\)/, 'pause is offered to everyone')
  assert.match(screen, /\{canApprove&&<button[^]*?toggleFlag\(c, 'revoked'\)/, 'cancel is offered to everyone')
})
