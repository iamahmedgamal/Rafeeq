import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PROMO_MAX_DAYS, promoDaysGuard } from '../api/promo.js'
import { promoCreateReview, promoExtendReview } from '../src/admin/promoReview.js'

test('minting Pro needs the owner, not the settings permission', () => {
  const source = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  const gate = source.indexOf("['admin_create', 'admin_extend'].includes(action) && staff.role !== 'owner'")
  const create = source.indexOf("if (action === 'admin_create')")
  const extend = source.indexOf("if (action === 'admin_extend')")
  assert.ok(gate > 0, 'the owner gate must exist')
  assert.ok(gate < create && gate < extend, 'the gate must run before either action')
})

test('a code past the cap needs an explicit owner confirmation', () => {
  assert.ok(PROMO_MAX_DAYS > 0 && PROMO_MAX_DAYS < 365, 'the cap sits below the absolute ceiling')
  assert.equal(promoDaysGuard(PROMO_MAX_DAYS, false), '')
  assert.match(promoDaysGuard(PROMO_MAX_DAYS + 1, false), /تأكيد المالك/)
  assert.equal(promoDaysGuard(PROMO_MAX_DAYS + 1, true), '')
  assert.match(promoDaysGuard(366, true), /365/, 'the absolute ceiling still applies')
})

test('the review marks a long code, and the panel sends that as the confirmation', () => {
  const plan = promoCreateReview({ codes: ['RFQ1234'], packageName: 'Rafeeq Pro', durationDays: PROMO_MAX_DAYS + 30, maxUses: 1, expiresAt: '' })
  assert.equal(plan.long, true)
  const short = promoCreateReview({ codes: ['RFQ1234'], packageName: 'Rafeeq Pro', durationDays: 30, maxUses: 1, expiresAt: '' })
  assert.equal(short.long, false)
  const panel = fs.readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')
  assert.match(panel, /ownerConfirmedLong:approved\.long===true/)
})

test('an extension is capped like a code, and the panel confirms it the same way', () => {
  const source = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  const extendBlock = source.slice(source.indexOf("if (action === 'admin_extend')"), source.indexOf("if (action === 'admin_update_payment')"))
  assert.ok(extendBlock.length > 0, 'the extension branch must be findable')
  assert.match(extendBlock, /promoDaysGuard\(daysNum, req\.body\?\.ownerConfirmedLong/, 'the extension passes through the same guard as a code')
  assert.match(promoDaysGuard(PROMO_MAX_DAYS + 1, false, 'التمديد'), /التمديد/, 'and the refusal names what is too long')
  assert.equal(promoDaysGuard(PROMO_MAX_DAYS + 1, true, 'التمديد'), '')
  assert.equal(promoExtendReview('u1', PROMO_MAX_DAYS + 1).long, true)
  assert.equal(promoExtendReview('u1', 30).long, false)
})
