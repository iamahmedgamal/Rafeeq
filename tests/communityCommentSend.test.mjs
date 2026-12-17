import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
const dict=fs.readFileSync('src/utils/communityI18n.js','utf8')
test('comment send has synchronous lock, deadline, retained newer draft, and unconditional release',()=>{
 const block=source.slice(source.indexOf('const submitComment ='),source.indexOf('const handleVote'))
 assert.match(block,/busy \|\| commentWrite.current/)
 assert.match(block,/withRequestDeadline/)
 assert.match(block,/d\[key\] === original/)
 assert.match(block,/finally/)
 assert.match(block,/commentWrite.current = null; setBusy\(false\)/)
 assert.match(block,/ما اتأكدش/);assert.match(dict,/delivery is unconfirmed/)
 assert.match(dict,/Refresh comments from start/)
})

test('a comment cannot carry a national ID or a phone number, the same rule a post is refused for',()=>{
 const block=source.slice(source.indexOf('const submitComment ='),source.indexOf('const handleVote'))
 assert.match(block,/PRIVATE_DIGITS\.test\(body\)/,'the comment is checked before it is sent')
 assert.match(block,/setMsg\(communityText\(lang,PRIVATE_DIGITS_MSG\)\)/,'the comment says the same thing the post says')
 assert.match(source,/const PRIVATE_DIGITS = \/\\b\[23\]\\d\{13\}\\b\|\\b01\[0125\]\\d\{8\}\\b\//,'one rule, used by both')
 assert.match(source,/if \(PRIVATE_DIGITS\.test\(newBody \+ \x27 \x27 \+ newTitle\)\)/,'the post still uses it too')
 const rule=/\b[23]\d{13}\b|\b01[0125]\d{8}\b/
 assert.ok(rule.test('29801011234567'),'a 14-digit national ID is caught')
 assert.ok(rule.test('كلمني على 01012345678'),'a phone number is caught')
 assert.ok(!rule.test('تعليق عادي على البوست'),'ordinary words pass')
})
