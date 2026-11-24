import test from 'node:test'
import assert from 'node:assert/strict'
import {userPostPage,mergeUserPosts} from '../src/admin/userPostPages.js'
const docs=Array.from({length:21},(_,i)=>({id:String(i),data:()=>({title:'post'+i})}))
test('user post pages use lookahead and retain exact snapshot cursor without date defaults',()=>{const p=userPostPage(docs);assert.equal(p.items.length,20);assert.equal(p.more,true);assert.equal(p.cursor,docs[19]);assert.equal(userPostPage(docs.slice(0,20)).more,false);assert.deepEqual(userPostPage([]),{items:[],cursor:null,more:false});assert.equal(p.items[0].createdAt,undefined)})
test('user post page overlap is unique without changing earlier rows',()=>{const a=[{id:'a',title:'old'}];assert.deepEqual(mergeUserPosts(a,[{id:'a',title:'new'},{id:'b'}]),[{id:'a',title:'new'},{id:'b'}]);assert.equal(a[0].title,'old')})
