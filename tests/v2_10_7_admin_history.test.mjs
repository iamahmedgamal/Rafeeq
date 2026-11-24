import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync('src/AdminCommunity.jsx','utf8')
test('admin history loads comments lazily without active-only filtering',()=>{
 const fn=src.slice(src.indexOf('const loadCommentHistory='),src.indexOf('useModal(!!editUser'))
 assert.match(fn,/collection\(db,'communityPosts',postId,'comments'\)/)
 assert.match(fn,/limit\(51\)/)
 assert.match(fn,/snapshot.docs.slice\(0,50\)/)
 assert.match(fn,/orderBy\(documentId\(\)\)/)
 assert.match(fn,/startAfter\(current.cursor\)/)
 assert.doesNotMatch(fn,/where\(/)
 assert.match(src,/c.deletedByUser/)
 assert.match(src,/العرض ده مش بيعيد نشر أي تعليق/)
})
test('post history has bounded cursor paging and states search scope',()=>{
 assert.match(src,/startAfter\(postCursor\),limit\(81\)/)
 assert.match(src,/postScopeRef.current==='all'\?orderBy\(documentId\(\)\)/)
 assert.match(src,/setPostMore\(snapshot.size>80\)/)
 assert.match(src,/البحث والفلاتر في المنشورات المحمّلة/)
 assert.match(src,/تحميل منشورات أقدم/)
 assert.match(src,/setPostBusy\(false\)/)
})
