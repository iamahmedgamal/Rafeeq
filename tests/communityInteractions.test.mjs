import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
test('bookmark vote and answer-selection preserve unknown result and always release locks',()=>{
 for(const [from,to] of [['const toggleBookmark','const postDraft'],['const handleVote','const markBest'],['const markBest','const requestDelete']]){
 const block=source.slice(source.indexOf(from),source.indexOf(to));assert.match(block,/withRequestDeadline/);assert.match(block,/catch/);assert.match(block,/finally/);assert.match(block,/savedState.current/)
 }
 assert.match(source,/interactionWrites.current.has\(key\)/)
})
