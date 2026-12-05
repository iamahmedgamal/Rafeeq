import test from 'node:test'
import assert from 'node:assert/strict'
import { sameService } from '../src/admin/serviceEditor.js'

// Real settings/pricing doc read twice at 2026-12-05 19:13 (plain read, then inside a transaction): same 12 values, different key order.
const plain = {quarterlyUsd:3.5,yearlyUsd:9.9,yearlyEgp:399,paymentEmails:'a@b.c, d@e.f',showPlans:true,paypalUrl:'https://www.paypal.com/paypalme/x',note:'n',instapayHandle:'https://ipn.eg/S/x',quarterlyEgp:129,monthlyUsd:1.5,updatedAt:'2026-11-18T18:11:03.088Z',monthlyEgp:49}
const inTransaction = {quarterlyUsd:3.5,note:'n',yearlyUsd:9.9,monthlyEgp:49,quarterlyEgp:129,yearlyEgp:399,showPlans:true,paymentEmails:'a@b.c, d@e.f',monthlyUsd:1.5,paypalUrl:'https://www.paypal.com/paypalme/x',instapayHandle:'https://ipn.eg/S/x',updatedAt:'2026-11-18T18:11:03.088Z'}

test('same pricing doc read in a different key order is not a change', () => {
  assert.notEqual(JSON.stringify(plain), JSON.stringify(inTransaction))
  assert.equal(sameService(plain, inTransaction), true)
})
test('nested maps are compared by content, not key order', () => {
  assert.equal(sameService({a:{x:1,y:2},l:[1,2]}, {l:[1,2],a:{y:2,x:1}}), true)
})
test('a real value change is still a change', () => {
  assert.equal(sameService(plain, {...inTransaction, monthlyEgp:50}), false)
  assert.equal(sameService(plain, {...inTransaction, extra:1}), false)
  assert.equal(sameService({l:[1,2]}, {l:[2,1]}), false)
  assert.equal(sameService(null, {}), false)
  assert.equal(sameService(null, null), true)
})
