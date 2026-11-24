import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogIntercityValue} from '../server/_catalogIntercitySafety.js'
const source={source:'https://example.test/manual',verifiedAt:'2026-03-01'}
test('intercity route import does not inherit old verified price or schedule',()=>{
 const before={company:'Fictional carrier',route:'Old route',from:'A',to:'B',fare:'100',schedule:'Old timetable',fareVerifiedAt:'2026-02-01',scheduleVerifiedAt:'2026-02-01',extra:'retain'}
 const value=catalogIntercityValue({company:before.company,route:'New route',from:'A',to:'B',...source},before)
 assert.equal(value.fareVerifiedAt,null);assert.equal(value.scheduleVerifiedAt,null)
 assert.equal(value.contentEdit.verification,'unconfirmed');assert.deepEqual(value.contentEdit.fields,['route'])
 assert.equal(value.fare,undefined);assert.equal(value.extra,undefined);assert.equal(before.scheduleVerifiedAt,'2026-02-01')
})
test('new and source-only intercity imports are manual entries, not schedule certification',()=>{
 for(const before of [undefined,{company:'Fictional',route:'A to B'}]){
  const value=catalogIntercityValue({company:'Fictional',route:'A to B',...source},before)
  assert.equal(value.contentEdit.sourceUrl,source.source);assert.equal(value.scheduleVerifiedAt,null)
 }
})
