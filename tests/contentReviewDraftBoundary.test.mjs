import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminAppContent.jsx',import.meta.url),'utf8')
test('preview/removal/refresh permission must not discard the retained content draft',()=>{
 // The boundary is a function body now: clean returns true, a draft or a queued cart asks before it is dropped.
 assert.match(source,/const allowDraftBoundary = \(\) => \{/)
 assert.match(source,/if \(!dirty && !cart\.length\) return true/)
 assert.match(source,/window\.confirm\(cart\.length/)
 assert.match(source,/if \(lock.current \|\| !ready \|\| !allowDraftBoundary\(\)\) return/)
 assert.match(source,/if \(allowDraftBoundary\(\)\) load\(\)/)
 assert.match(source,/if \(allowDraftBoundary\(\)\) propose\(\{ schemaVersion/)
 // The cart owns its own queued entries now, so abandon is the same boundary the other exits use.
 assert.match(source,/const abandon = \(\) => allowDraftBoundary\(\)/)
})
