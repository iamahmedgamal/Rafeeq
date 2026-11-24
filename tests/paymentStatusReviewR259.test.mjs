import test from 'node:test'
import assert from 'node:assert/strict'
import {paymentStatusSnapshot,paymentStatusMatches,paymentStatusReview} from '../src/admin/paymentStatusReview.js'
const row={id:'fictional-payment',uid:'member',status:'activated',isTest:false,delivered:true,amount:39,currency:'EGP',txRef:'FICT123'}
test('payment state review fences recipient, value, reference and settlement state',()=>{const expected=paymentStatusSnapshot(row);assert.ok(paymentStatusMatches({...row,irrelevant:1},expected));for(const patch of [{uid:'other'},{status:'refunded'},{isTest:true},{delivered:false},{amount:40},{currency:'USD'},{txRef:'changed'}])assert.equal(paymentStatusMatches({...row,...patch},expected),false);assert.equal(paymentStatusMatches(row,null),null)})
test('refund-record review names exact target and no money movement or subscription cancellation',()=>{const review=paymentStatusReview(row,{status:'refunded'},'Fictional reason');for(const value of ['fictional-payment','member','39','EGP','FICT123','activated','refunded','Fictional reason','مش تحويل فلوس أو إلغاء اشتراك'])assert.ok(review.includes(value))})
