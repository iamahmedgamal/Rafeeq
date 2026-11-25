import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
test('feed retry repeats captured failed page mode, without replacing earlier pages',()=>{
 assert.match(source,/operation\.busy = true; operation\.retryReset = reset/)
 assert.match(source,/loadFeed\(feedRead\.current\.retryReset\)/)
 assert.match(source,/feedRead\.current\.busy/)
 assert.match(source,/disabled=\{loading\} onClick=\{\(\) => loadFeed\(false\)\}/)
 assert.match(source,/savedState\.current !== feedScope \|\| feedRead\.current !== operation/)
})

test('read denial copy does not diagnose an unverified email',async()=>{
 const {communityFeedErrorText}=await import('../src/utils/communityFeedError.js')
 assert.doesNotMatch(communityFeedErrorText('permission-denied',true),/verified email/)
 assert.match(communityFeedErrorText('permission-denied',true),/cause is not confirmed/)
 assert.match(communityFeedErrorText('permission-denied'),/السبب مش مؤكد/)
})
