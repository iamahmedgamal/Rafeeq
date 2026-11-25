import test from 'node:test'
import assert from 'node:assert/strict'
import {commentPage,commentThreads} from '../src/utils/communityComments.js'
test('comment identity page includes undated records and retains exact lookahead cursor',()=>{
 const docs=Array.from({length:26},(_,n)=>({id:'c'+n,data:()=>({status:'active',body:'row'})})),page=commentPage(docs)
 assert.equal(page.rows.length,25);assert.equal(page.cursor.id,'c24');assert.equal(page.hasMore,true)
 assert.equal(commentPage(docs.slice(0,25)).hasMore,false);assert.equal(commentPage([]).cursor,null)
})
test('replies remain visible before missing parent arrives, including cycles and nested legacy rows',()=>{
 const rows=[{id:'child',parentCommentId:'parent'},{id:'orphan',parentCommentId:'absent'},{id:'a',parentCommentId:'b'},{id:'b',parentCommentId:'a'},{id:'self',parentCommentId:'self'}]
 assert.equal(commentThreads(rows).roots.length,5)
 const thread=commentThreads([...rows,{id:'parent'}]);assert.equal(thread.roots.length,5);assert.equal(thread.replies.parent[0].id,'child')
 const visible=[...thread.roots,...Object.values(thread.replies).flat()];assert.equal(new Set(visible.map(c=>c.id)).size,6)
})
test('nonactive and removed comment rows never render',()=>{
 const page=commentPage(['active','hold','deleted'].map((status,n)=>({id:String(n),data:()=>({status})})))
 assert.deepEqual(page.rows.map(c=>c.id),['0'])
})
