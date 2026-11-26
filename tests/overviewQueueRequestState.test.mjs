import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
test('Overview queue list never calls an unrequested source loading',()=>{
 const text=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')
 assert.ok(text.includes("sourceMessage(count?.state || (familyStates.queues?.state==='loading'?'loading':'not_requested'))"))
 assert.ok(text.includes("id==='queues'"))
 assert.ok(!text.includes('[queueKey, refresh,requested]'))
})
