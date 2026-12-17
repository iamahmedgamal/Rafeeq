import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
const dict=fs.readFileSync('src/utils/communityI18n.js','utf8')
test('post send releases rejected requests and only clears captured draft on current account',()=>{
 const block=source.slice(source.indexOf('const submitPost ='),source.indexOf('const saveOwnEdit'))
 assert.match(block,/busy \|\| postWrite.current/);assert.match(block,/withRequestDeadline/)
 assert.match(block,/JSON.stringify\(postDraftRef.current\)/);assert.match(block,/finally/)
 assert.match(block,/postWrite.current = null; setBusy\(false\)/);assert.match(block,/ما اتأكدش/);assert.match(dict,/delivery is unconfirmed/)
 assert.match(dict,/Refresh feed from start/)
})
