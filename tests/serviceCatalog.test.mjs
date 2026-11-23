import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeServiceCatalog} from '../src/utils/serviceCatalog.js'
test('confirmed empty remote service catalog restores builtins, unconfirmed data does not erase',()=>{
 const base=[{id:'a',name:'base',docs:['keep']}]
 assert.deepEqual(mergeServiceCatalog(base,[{id:'a',name:'edit'},{id:'b',name:'new'}]),[{id:'a',name:'edit',docs:['keep']},{id:'b',name:'new'}])
 assert.deepEqual(mergeServiceCatalog(base,[]),base)
 assert.equal(mergeServiceCatalog(base,null),null)
 assert.equal(mergeServiceCatalog(base,undefined),null)
})
