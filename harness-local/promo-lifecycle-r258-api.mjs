import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,read,setWriteHook} from './selected-api-env.mjs'
import promo from '../api/promo.js'
for(const who of ['staff','first','second','third'])await provision(who)
const e=await env(),base='https://firestore.googleapis.com/v1/projects/rafeeq-22196/databases/(default)/documents'
async function invoke(who,body){let status=200,result;await promo({method:'POST',headers:{authorization:'Bearer '+users[who].token,origin:'http://localhost:8803'},body},{setHeader(){},getHeader(){},status(value){status=value;return this},json(value){result=value;return this},end(){return this}});return{...result,status}}
const fields=async p=>(await read(p)).data.fields
const seed=async(path,value)=>e.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),...path.split('/')),value))
const clearRate=who=>seed('rateLimits/promo_'+users[who].uid,{windowStart:Date.now()-3600001,lastAttemptMs:0,count:0})
try{
 await seed('admins/'+users.staff.email,{role:'superadmin'})
 for(const [code,patch]of Object.entries({EXPIRED:{expiresAt:'2020-01-01T00:00:00Z'},FUTURE:{startsAt:'2099-01-01T00:00:00Z'},EXHAUSTED:{usedCount:1},PAUSED:{paused:true},REVOKED:{revoked:true},ONEUSE:{},ATOMIC:{},EXTEND:{}}))await seed('promoCodes/TEST-'+code,{code:'TEST-'+code,active:true,durationDays:7,usedCount:0,maxUses:1,...patch})
 for(const code of ['EXPIRED','FUTURE','EXHAUSTED','PAUSED','REVOKED']){await clearRate('first');assert.equal((await invoke('first',{action:'redeem',code:'TEST-'+code})).status,400);assert.equal((await read('subscriptions/'+users.first.uid)).status,404)}
 const first=await invoke('first',{action:'redeem',code:'TEST-ONEUSE'});assert.equal(first.status,429);await clearRate('first')
 const pair=await Promise.all(['first','second'].map(who=>invoke(who,{action:'redeem',code:'TEST-ONEUSE'})));assert.equal(pair.filter(r=>r.status===200).length,1,JSON.stringify(pair));assert.equal((await fields('promoCodes/TEST-ONEUSE')).usedCount.integerValue,'1');assert.equal((await read('promoRedemptions')).data.documents.length,1)
 const winner=pair[0].status===200?'first':'second';await clearRate(winner);assert.equal((await invoke(winner,{action:'redeem',code:'TEST-ONEUSE'})).status,400)
 await clearRate('third');setWriteHook((url,init)=>url.endsWith(':commit')&&init.body?.includes('/promoRedemptions/TEST-ATOMIC_')?Response.json({error:{status:'ABORTED'}},{status:409}):null)
 assert.equal((await invoke('third',{action:'redeem',code:'TEST-ATOMIC'})).status,409);setWriteHook(null);assert.equal((await fields('promoCodes/TEST-ATOMIC')).usedCount.integerValue,'0');assert.equal((await read('subscriptions/'+users.third.uid)).status,404);assert.equal((await read('promoRedemptions/TEST-ATOMIC_'+users.third.uid)).status,404)
 const expiry=new Date(Date.now()+5*86400000).toISOString();await seed('subscriptions/'+users.third.uid,{tier:'pro',status:'active',startsAt:'2026-01-01T00:00:00Z',expiresAt:expiry});await clearRate('third');assert.equal((await invoke('third',{action:'redeem',code:'TEST-EXTEND'})).status,200);const subscription=await fields('subscriptions/'+users.third.uid);assert.equal(Date.parse(subscription.expiresAt.stringValue)-Date.parse(expiry),7*86400000);assert.equal(subscription.startsAt.stringValue,'2026-01-01T00:00:00Z')
 const flags={paused:false,revoked:false};assert.equal((await invoke('staff',{action:'admin_update_code_status',code:'TEST-ATOMIC',field:'paused',value:true,expectedFlags:flags})).status,200)
 assert.equal((await invoke('staff',{action:'admin_update_code_status',code:'TEST-ATOMIC',field:'revoked',value:true,expectedFlags:flags})).status,409)
 await seed('paymentRequests/FICTIONAL-REFUND',{uid:users.third.uid,status:'activated',delivered:true,amount:39,currency:'EGP',txRef:'FICT123'})
 const beforeSub=(await read('subscriptions/'+users.third.uid)).data
 const {paymentStatusSnapshot}=await import('../src/admin/paymentStatusReview.js');const expectedPayment=paymentStatusSnapshot({uid:users.third.uid,status:'activated',delivered:true,amount:38,currency:'EGP',txRef:'FICT123'});assert.equal((await invoke('staff',{action:'admin_update_payment',requestId:'FICTIONAL-REFUND',status:'refunded',reason:'Stale reviewed amount',expectedPayment})).status,409);assert.equal((await fields('paymentRequests/FICTIONAL-REFUND')).status.stringValue,'activated')
 assert.equal((await invoke('staff',{action:'admin_update_payment',requestId:'FICTIONAL-REFUND',status:'refunded',reason:'Fictional refund already sent'})).status,200)
 assert.equal((await fields('paymentRequests/FICTIONAL-REFUND')).status.stringValue,'refunded');assert.notDeepEqual((await read('subscriptions/'+users.third.uid)).data,beforeSub)
 assert.equal((await invoke('staff',{action:'admin_update_payment',requestId:'FICTIONAL-REFUND',status:'processing',reason:'Try reopen'})).status,409)
 const audit=(await read('proAuditLogs')).data.documents.filter(x=>x.fields.requestId?.stringValue==='FICTIONAL-REFUND');assert.equal(audit.length,1);assert.equal(audit[0].fields.prevStatus.stringValue,'activated');assert.equal(audit[0].fields.nextStatus.stringValue,'refunded')
 console.log('PROMO_EXPIRY_FLAGS_EXHAUSTION_LAST_USE_RACE_ATOMIC_FAILURE_EXTENSION_PASS')
}finally{setWriteHook(null);await e.cleanup()}
