import test from 'node:test'
import assert from 'node:assert/strict'
import {EVENTS_SAMPLE_LIGHT,EVENTS_SAMPLE_LARGE,largeSampleLabel,canRefresh,afterRefresh,keepOnFailure,REFRESH_COOLDOWN_MS,QUOTA_BACKOFF_MS,waitText} from '../src/admin/refreshPolicy.js'
test('label carries the same constant as the query limit',()=>{ assert.ok(largeSampleLabel().includes(String(EVENTS_SAMPLE_LARGE))); assert.ok(EVENTS_SAMPLE_LIGHT<EVENTS_SAMPLE_LARGE) })
test('cooldown blocks a second press inside a minute, then allows',()=>{
 const t=1e12,s=afterRefresh({},'ok',t)
 assert.equal(canRefresh(s,t+1000).reason,'cooldown'); assert.equal(canRefresh(s,t+REFRESH_COOLDOWN_MS+1).ok,true); assert.equal(canRefresh({},t).ok,true)
})
test('quota error blocks retries for the backoff window and ok clears it',()=>{
 const t=1e12,s=afterRefresh({},'quota',t)
 const c=canRefresh(s,t+REFRESH_COOLDOWN_MS+1); assert.equal(c.ok,false); assert.equal(c.reason,'quota'); assert.ok(c.waitMs>0)
 assert.equal(canRefresh(s,t+QUOTA_BACKOFF_MS+1).ok,true)
 assert.equal(afterRefresh(s,'ok',t+QUOTA_BACKOFF_MS+5).quotaAt,0)
})
test('failure keeps the old value as stale with its time; first failure stays null, never zero',()=>{
 assert.deepEqual(keepOnFailure({value:62,at:5},null,'quota',9),{value:62,at:5,stale:true})
 assert.deepEqual(keepOnFailure(null,null,'error',9),{value:null,at:null,stale:false})
 assert.deepEqual(keepOnFailure({value:62,at:5},70,'ok',9),{value:70,at:9,stale:false})
})
test('wait text',()=>{ assert.equal(waitText(20000),'بعد دقيقة'); assert.equal(waitText(25*60e3),'بعد 25 دقيقة') })
