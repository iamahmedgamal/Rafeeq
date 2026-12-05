import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
test('Overview queue list never calls an unrequested source loading',()=>{
 const text=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')
 // 05/12/2026: re-pinned to the honest-states foot added in dashboard batch 2 (parent ruling 19:40). The loading
 // fallback is gone; the foot now shows the family state itself, defaulting to not_requested when it is absent.
 assert.ok(text.includes("sourceMessage(familyStates.queues?.state || 'not_requested')"))
 assert.ok(text.includes("id==='queues'"))
 assert.ok(!text.includes('[queueKey, refresh,requested]'))
})
