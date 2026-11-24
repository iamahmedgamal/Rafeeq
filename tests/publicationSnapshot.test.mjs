import test from 'node:test'
import assert from 'node:assert/strict'
import {samePublicationSnapshot} from '../src/admin/publicationSnapshot.js'
test('reviewed restoration compares full structure independent of object key order',()=>{assert.equal(samePublicationSnapshot({b:[{x:1,y:2}],a:0},{a:0,b:[{y:2,x:1}]}),true);assert.equal(samePublicationSnapshot({a:[1,2]},{a:[2,1]}),false);assert.equal(samePublicationSnapshot({a:0},{}),false);assert.equal(samePublicationSnapshot({a:false},{a:0}),false)})
