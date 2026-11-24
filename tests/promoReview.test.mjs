import test from 'node:test'
import assert from 'node:assert/strict'
import {promoCreateReview,promoExtendReview} from '../src/admin/promoReview.js'
const input={codes:['TEST_1234'],packageName:'Pro',durationDays:30,maxUses:1,expiresAt:''}
test('promo review preserves exact codes and rejects silent coercion/duplication',()=>{
 const p=promoCreateReview(input);assert.equal(p.codes[0],'TEST_1234');assert.equal(p.durationDays,30)
 for(const patch of [{codes:['abc']},{codes:['SAME','same']},{durationDays:366},{durationDays:1.2},{maxUses:0},{packageName:''},{expiresAt:'2000-01-01'},{codes:['bad code']}])assert.throws(()=>promoCreateReview({...input,...patch}))
})
test('extension review captures target and bounded integer days without fallback30',()=>{
 assert.deepEqual(promoExtendReview(' user_12 ',12),{action:'admin_extend',uid:'user_12',addDays:12})
 for(const value of [0,'',1.5,366,NaN])assert.throws(()=>promoExtendReview('user',value))
 for(const uid of ['', 'bad/uid'])assert.throws(()=>promoExtendReview(uid,30))
})

import fs from 'node:fs'
test('promo creation keeps audit in the same commit, no ignored audit failure',()=>{const s=fs.readFileSync(new URL('../api/promo.js',import.meta.url),'utf8');const branch=s.slice(s.indexOf("if (action === 'admin_create')"),s.indexOf("if (action === 'admin_extend')"));assert.match(branch,/writes.push\(partialUpdateWrite/);assert.doesNotMatch(branch,/catch\(\(\) => \{\}\)/)})
