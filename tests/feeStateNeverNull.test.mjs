import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceDraft } from '../src/admin/serviceEditor.js'

// Ahmed, 21 Dec 2026: a fee row with no state prints its amount with no badge and no sentence, which reads exactly
// like a price someone verified. The editor already defaults a NEW row to unconfirmed; this holds the other half -
// a row that is preserved as it was cannot come back stateless either.
const row = fees => ({ id: 'svc-x', name: 'خدمة', fees })
const form = fees => ({ name: 'خدمة', nameEn: 'Service', source: 'https://cso.moi.gov.eg', note: '', online: '', channelNote: '', where: '', office: '', duration: '', warning: '', sourceNote: 'https://cso.moi.gov.eg', fees, docs: '', steps: '', options: '', sources: 'الجهة|https://cso.moi.gov.eg' })

test('a legacy fee row with no state is saved with one', () => {
  const patch = serviceDraft(form('رسم:50'), row([{ label: 'رسم', price: '50' }]), undefined, [], 'ar')
  const fees = patch.patch ? patch.patch.fees : patch.fees
  assert.equal(fees.length, 1, 'the row is still there')
  assert.equal(fees[0].state, 'unconfirmed', 'and it carries a state, so the screen can say what it is')
})

test('a row that already names its state keeps it', () => {
  const patch = serviceDraft(form('رسم:50'), row([{ label: 'رسم', price: '50', state: 'current', sourceDate: '2026-12-01' }]), undefined, [], 'ar')
  const fees = patch.patch ? patch.patch.fees : patch.fees
  assert.equal(fees[0].state, 'current')
})

test('a new row is unconfirmed, never stateless', () => {
  const patch = serviceDraft(form('رسم جديد:70'), row([]), undefined, [], 'ar')
  const fees = patch.patch ? patch.patch.fees : patch.fees
  assert.equal(fees[0].state, 'unconfirmed')
})
