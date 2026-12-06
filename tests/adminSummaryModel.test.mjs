import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSummary,isStale,ageLabel,readCache,STALE_AFTER_MS} from '../src/admin/summaryModel.js'
const t=Date.parse('2026-12-04T10:00:00Z')
test('parse: real numbers only, ok:false and junk become null, missing time rejected',()=>{
 assert.equal(parseSummary(null),null); assert.equal(parseSummary({summary:{usersTotal:1}}),null)
 const s=parseSummary({asOf:t,summary:{usersTotal:62,usersGoogle:-1,usersAnonymous:'x',installs:5,eventsTotal:281,ok:{eventsTotal:false,installs:true}}})
 assert.equal(s.usersTotal,62); assert.equal(s.usersGoogle,null); assert.equal(s.usersAnonymous,null); assert.equal(s.installs,5); assert.equal(s.eventsTotal,null)
})
test('stale and age',()=>{
 const s=parseSummary({asOf:t,summary:{}})
 assert.equal(isStale(s,t+1000),false); assert.equal(isStale(s,t+STALE_AFTER_MS+1),true); assert.equal(isStale(null),true)
 // Re-pinned with the parent's approval: the relative time is «قبل …» with the dual and plural forms spelled out,
 // because «آخر تحديث من 5 ساعة» is not Arabic. Before: 'من 3 ساعة'. After: 'قبل 3 ساعات'.
 assert.equal(ageLabel(s,t+3*3600e3),'قبل 3 ساعات')
 assert.equal(ageLabel(s,t+3600e3),'قبل ساعة'); assert.equal(ageLabel(s,t+2*3600e3),'قبل ساعتين')
 assert.equal(ageLabel(s,t+30e3),'قبل أقل من دقيقة'); assert.equal(ageLabel(s,t+2*6e4),'قبل دقيقتين')
 assert.equal(ageLabel(s,t+30*24*3600e3),'قبل 30 يوم')
})
test('cache roundtrip keeps its own timestamp; bad cache is null',()=>{
 const s=parseSummary({asOf:t,summary:{usersGoogle:3}})
 const back=readCache(JSON.stringify(s)); assert.equal(back.usersGoogle,3); assert.equal(back.asOf,t); assert.equal(readCache('{bad'),null)
})

test('the production-only counts pass through the parser and a failed one is null, not zero',()=>{
 const s=parseSummary({asOf:Date.now(),summary:{installsProd:3,eventsProd:12,ok:{eventsProd:false}}})
 assert.equal(s.installsProd,3);assert.equal(s.eventsProd,null)
})
