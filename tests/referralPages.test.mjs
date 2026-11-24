import test from 'node:test'
import assert from 'node:assert/strict'
import {REFERRAL_PAGE,referralPage,mergeReferrals} from '../src/admin/referralPages.js'
test('referral pages look ahead without consuming next page or trusting document id fields',()=>{const docs=Array.from({length:101},(_,i)=>({id:String(i),data:()=>({id:'spoofed',status:'registered'})}));const p=referralPage(docs);assert.equal(REFERRAL_PAGE,100);assert.equal(p.rows.length,100);assert.equal(p.rows[0].id,'0');assert.equal(p.cursor,docs[99]);assert.equal(p.more,true);assert.equal(referralPage(docs.slice(0,100)).more,false);assert.deepEqual(referralPage([]),{rows:[],cursor:null,more:false})})
test('referral overlap merge retains unique identities with newest data without mutating old page',()=>{const old=[{id:'a',status:'pending'}];assert.deepEqual(mergeReferrals(old,[{id:'a',status:'registered'},{id:'b'}]),[{id:'a',status:'registered'},{id:'b'}]);assert.equal(old[0].status,'pending')})
