import test from 'node:test'
import assert from 'node:assert/strict'
import { listAllAccounts } from '../server/_adminStats.js'
import { referralMetrics } from '../src/admin/referralMetrics.js'

test('B4 an Auth account repeated across response pages is counted once',async()=>{
 let calls=0
 const result=await listAllAccounts('local','fixture',async()=>Response.json({userInfo:++calls===1?Array.from({length:500},(_,i)=>({localId:'user-'+i})): [{localId:'user-0'},{localId:'new-user'}]}))
 assert.equal(calls,2);assert.equal(result.users.length,501);assert.equal(result.truncated,false)
})
test('B4 a malformed Auth account without its unique ID cannot become a counted account',async()=>{
 await assert.rejects(listAllAccounts('local','fixture',async()=>Response.json({userInfo:[{}]})),/Invalid account record/)
})
test('B4 referral totals include an inviter outside the limited profile sample without inventing their profile metrics',()=>{
 const result=referralMetrics([],[{inviterUid:'outside',inviteeUid:'new',status:'registered',inviterBonus:0,inviteeBonus:5}])
 assert.equal(result.total,1);assert.equal(result.holders.length,1);assert.equal(result.holders[0].count,1)
 assert.equal(result.holders[0].referralPoints,0);assert.equal(result.holders[0].totalPoints,null)
})
