import test from 'node:test'
import assert from 'node:assert/strict'
import {STAFF_PAGE,staffPage,mergeStaffRows} from '../src/admin/staffPages.js'
const docs=Array.from({length:51},(_,i)=>({id:`staff-${i}`,data:()=>({role:'admin',email:'spoof'})}))
test('staff page uses actual identity,50row lookahead and last included cursor',()=>{assert.equal(STAFF_PAGE,50);const page=staffPage(docs);assert.equal(page.rows.length,50);assert.equal(page.rows[0].email,'staff-0');assert.equal(page.cursor,docs[49]);assert.equal(page.more,true);assert.equal(staffPage(docs.slice(0,50)).more,false);assert.deepEqual(staffPage([]),{rows:[],cursor:null,more:false})})
test('staff continuation deduplicates actual email while keeping order',()=>{assert.deepEqual(mergeStaffRows([{email:'a',role:'admin'},{email:'b'}],[{email:'a',role:'moderator'},{email:'c'}]),[{email:'a',role:'moderator'},{email:'b'},{email:'c'}])})
