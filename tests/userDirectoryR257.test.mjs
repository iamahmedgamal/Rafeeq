import test from 'node:test'
import assert from 'node:assert/strict'
import {USER_DIRECTORY_PAGE,userDirectoryPage,mergeDirectoryRows} from '../src/admin/userDirectory.js'
test('user directory has no date prerequisite and keeps provider UID with25row lookahead',()=>{const docs=Array.from({length:26},(_,i)=>({id:'uid-'+i,data:()=>({uid:'untrusted-embedded',name:'Member'})})),page=userDirectoryPage(docs);assert.equal(USER_DIRECTORY_PAGE,25);assert.equal(page.rows.length,25);assert.equal(page.rows[0].uid,'uid-0');assert.equal(page.cursor,docs[24]);assert.equal(page.more,true);assert.equal(userDirectoryPage(docs.slice(0,25)).more,false);assert.deepEqual(userDirectoryPage([]),{rows:[],cursor:null,more:false})})
test('directory continuation deduplicates by true UID and keeps newest read data',()=>{const a=[{uid:'a',name:'old'},{uid:'b'}],b=[{uid:'a',name:'new'},{uid:'c'}];assert.deepEqual(mergeDirectoryRows(a,b),[b[0],a[1],b[1]]);assert.equal(a[0].name,'old')})
