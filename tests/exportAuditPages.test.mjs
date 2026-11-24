import test from 'node:test'
import assert from 'node:assert/strict'
import {exportAuditPage,mergeExportAudit,exportAuditDate} from '../src/admin/exportAuditPages.js'
const docs=Array.from({length:21},(_,i)=>({id:String(i),data:()=>({status:'completed'})}))
test('export audit lookahead preserves cursor and continuation boundary',()=>{const page=exportAuditPage(docs);assert.equal(page.rows.length,20);assert.equal(page.cursor,docs[19]);assert.equal(page.more,true);assert.equal(exportAuditPage(docs.slice(0,20)).more,false);assert.deepEqual(exportAuditPage([]),{rows:[],cursor:null,more:false})})
test('overlap merge retains unique stable identities without mutating old page',()=>{const old=[{id:'a',status:'started'},{id:'b'}],next=[{id:'a',status:'completed'},{id:'c'}];assert.deepEqual(mergeExportAudit(old,next),[{id:'a',status:'completed'},{id:'b'},{id:'c'}]);assert.equal(old[0].status,'started')})
test('audit dates handle Firestore timestamps, strings and malformed dates without object render',()=>{assert.notEqual(exportAuditDate({toDate:()=>new Date('2026-11-24T12:00:00Z')}),'تاريخ غير متاح');assert.notEqual(exportAuditDate('2026-11-24T12:00:00Z'),'تاريخ غير متاح');for(const x of [null,undefined,{},'bad',{toDate(){throw Error()}}])assert.equal(exportAuditDate(x),'تاريخ غير متاح')})
