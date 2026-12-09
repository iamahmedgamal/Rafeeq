import test from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_DRAFT_NAVIGATION, allowAdminNavigation, attachAdminDraftProtection, adminHistoryIndex, adminHistoryRollback } from '../src/admin/draftNavigation.js'
class Target extends EventTarget {
  callbacks=new Map()
  addEventListener(name, callback) { super.addEventListener(name,callback);this.callbacks.set(name,callback) }
  removeEventListener(name, callback) { super.removeEventListener(name,callback);this.callbacks.delete(name) }
}
const setup=({dirty=true,saving=false,answer=false}={})=>{
 const target=new Target(),calls={confirm:0,alert:0}
 const detach=attachAdminDraftProtection(target,{dirty,saving,confirm:()=>{calls.confirm++;return answer},alert:()=>calls.alert++})
 return {target,calls,detach}
}
test('clean editor has no unload listener and navigation is allowed',()=>{const {target,calls}=setup({dirty:false});assert.equal(allowAdminNavigation(target),true);assert.deepEqual(calls,{confirm:0,alert:0});assert.equal(target.callbacks.size,0)})
test('cancel preserves navigation boundary until explicitly confirmed',()=>{const {target,calls}=setup();assert.equal(allowAdminNavigation(target),false);assert.equal(allowAdminNavigation(target),false);assert.equal(calls.confirm,2)})
test('accepting draft abandonment permits navigation',()=>{const {target,calls}=setup({answer:true});assert.equal(allowAdminNavigation(target),true);assert.equal(calls.confirm,1)})
test('inflight save cannot be abandoned even with positive confirmation default',()=>{const {target,calls}=setup({saving:true,answer:true});assert.equal(allowAdminNavigation(target),false);assert.deepEqual(calls,{confirm:0,alert:1})})
test('unload warns and cleanup removes both listeners',()=>{const {target,detach}=setup();let prevented=false;const event={preventDefault(){prevented=true},returnValue:undefined};target.callbacks.get('beforeunload')(event);assert.equal(prevented,true);assert.equal(event.returnValue,'');detach();assert.equal(allowAdminNavigation(target),true);assert.equal(target.callbacks.has(ADMIN_DRAFT_NAVIGATION),false);assert.equal(target.callbacks.size,0)})
test('history rollback handles canceled Back and Forward without a new entry',()=>{assert.equal(adminHistoryRollback({rfqAdminIndex:3},{rfqAdminIndex:1}),2);assert.equal(adminHistoryRollback({rfqAdminIndex:1},{rfqAdminIndex:3}),-2);assert.equal(adminHistoryIndex({rfqAdminIndex:'bad'}),0);assert.equal(adminHistoryIndex(undefined),0);assert.equal(adminHistoryRollback({},{}),1)})
