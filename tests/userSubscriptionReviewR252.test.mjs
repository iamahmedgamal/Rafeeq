import test from 'node:test'
import assert from 'node:assert/strict'
import {captureSubscriptionAction,subscriptionActionReview} from '../src/admin/userSubscriptionReview.js'
test('subscription review captures recipient, action and exact days with current expiry semantics',()=>{const input={uid:'fictional',name:'Member',email:'member@example.test',action:'admin_extend',days:'90'},review=captureSubscriptionAction(input);input.days=365;assert.equal(review.addDays,90);assert.ok(Object.isFrozen(review));const text=subscriptionActionReview(review);for(const value of ['fictional','Member','member@example.test','90','بتضاف لتاريخ نهايته'])assert.ok(text.includes(value));assert.deepEqual(Object.keys(review),['uid','name','email','action','addDays'])})
test('revoke review disclaims refund, carries the written reason and never carries extension days',()=>{
 assert.throws(()=>captureSubscriptionAction({uid:'member',action:'admin_revoke_sub',days:'bad'}),/سبب/)
 assert.throws(()=>captureSubscriptionAction({uid:'member',action:'admin_revoke_sub',reason:'قصير'}))
 const review=captureSubscriptionAction({uid:'member',action:'admin_revoke_sub',reason:'  طلب العميل إلغاء الاشتراك  '})
 assert.ok(!Object.hasOwn(review,'addDays'))
 assert.equal(review.reason,'طلب العميل إلغاء الاشتراك')
 const text=subscriptionActionReview(review)
 assert.ok(text.includes('مش استرداد فلوس'))
 assert.ok(text.includes('طلب العميل إلغاء الاشتراك'))
})
test('invalid action, absent account or fractional/out-of-range days cannot reach commit',()=>{for(const patch of [{uid:''},{action:'remove'},{days:0},{days:366},{days:1.5},{days:'bad'}])assert.throws(()=>captureSubscriptionAction({uid:'member',action:'admin_extend',days:30,...patch}))})
