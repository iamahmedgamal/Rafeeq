import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
// Rewritten when the queue row stopped collapsing every non-loading family state to «not requested». The intent is
// unchanged and now enforced where it belongs: a source that was never requested is still never called loading, and
// the label is a function whose only path to 'loading' is a family that is actually loading. A failed or stalled
// read now says so instead of asking the reader to press a button this screen does not have.
test('Overview queue list never calls an unrequested source loading',()=>{
 const text=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')
 assert.ok(text.includes('sourceMessage(queueStateLabel(count?.state, familyStates.queues?.state))'))
 assert.ok(!text.includes("'loading':'not_requested'"))
 assert.ok(text.includes("id==='queues'"))
 assert.ok(!text.includes('[queueKey, refresh,requested]'))
})
