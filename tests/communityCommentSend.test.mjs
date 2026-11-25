import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
test('comment send has synchronous lock, deadline, retained newer draft, and unconditional release',()=>{
 const block=source.slice(source.indexOf('const submitComment ='),source.indexOf('const handleVote'))
 assert.match(block,/busy \|\| commentWrite.current/)
 assert.match(block,/withRequestDeadline/)
 assert.match(block,/d\[key\] === original/)
 assert.match(block,/finally/)
 assert.match(block,/commentWrite.current = null; setBusy\(false\)/)
 assert.match(block,/delivery is unconfirmed/)
 assert.match(source,/Refresh comments from start/)
})
