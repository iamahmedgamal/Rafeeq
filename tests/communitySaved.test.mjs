import test from 'node:test'
import assert from 'node:assert/strict'
import {savedBookmarkPage, readSavedPostPage, mergeSavedPosts} from '../src/utils/communitySaved.js'
const docs = n => Array.from({length:n},(_,i)=>({id:'bm'+i,data:()=>({postId:'post'+i})}))
test('saved identity paging has 25 rows and a lookahead without losing undated entries',()=>{
 const page=savedBookmarkPage(docs(26));assert.equal(page.entries.length,25);assert.equal(page.cursor.id,'bm24');assert.equal(page.hasMore,true)
 assert.equal(savedBookmarkPage(docs(25)).hasMore,false);assert.equal(savedBookmarkPage([]).cursor,null)
})
test('saved page fetches actual saved identities independently of feed, bounds each read and excludes unavailable posts',async()=>{
 const calls=[];const page=await readSavedPostPage(async()=>docs(26),async ids=>{calls.push(ids);return ids.map(id=>({id,status:id==='post1'?'hold':'active',deletedByUser:id==='post2'}))})
 assert.deepEqual(calls.map(c=>c.length),[10,10,5]);assert.equal(page.posts.length,23);assert.equal(page.posts[0].id,'post0');assert.equal(page.posts.at(-1).id,'post24')
})
test('failed post read rejects entire page for unchanged cursor/retry, merging deduplicates',async()=>{
 await assert.rejects(readSavedPostPage(async()=>docs(26),async()=>{throw Error('denied')}))
 assert.deepEqual(mergeSavedPosts([{id:'a',title:'old'}],[{id:'a',title:'new'},{id:'b'}]),[{id:'a',title:'new'},{id:'b'}])
})
