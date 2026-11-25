import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const rules = fs.readFileSync('firestore.rules', 'utf8')
const community = fs.readFileSync('src/components/Community.jsx', 'utf8')
const api = fs.readFileSync('api/community.js', 'utf8')
test('post rules do not let ordinary readers see deleted content', () => {
  const block = rules.slice(rules.indexOf('match /communityPosts/{pid}'), rules.indexOf('match /referralCodes/'))
  assert.match(block, /resource\.data\.status == 'active'/)
  assert.match(block, /can\('community'\)/)
  assert.doesNotMatch(block, /get\('status'/)
  assert.match(block, /communityPosts\/\$\(pid\)\)\.data\.status == 'active'/)
})
test('client queries filter on status so they satisfy the rules', () => {
  const pagedComments = community.slice(community.indexOf('const loadComments ='), community.indexOf('const [commentDraft'))
  assert.match(pagedComments, /where\('status', '==', 'active'\)/)
  assert.match(community, /where\('status','==','active'\)/)
  assert.match(community, /await loadComments\(focusPostId, true\)/)
  assert.match(community, /if \(live && target.exists\(\) && target.data\(\).status === 'active'/)
})
test('delete_item records deletedAt', () => { assert.match(api, /deletedAt: nowIso/) })

test('new comments require active post and active reply parent',()=>{
 const block=api.slice(api.indexOf("if (action === 'create_comment')"),api.indexOf("if (action === 'vote')"))
 assert.match(block,/post\.status !== 'active'/)
 assert.match(block,/parentComment\.status !== 'active'/)
 assert.match(block,/targetPathOf\('comment', postId, parentCommentId\)/)
})
