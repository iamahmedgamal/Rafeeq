import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminAppContent.jsx',import.meta.url),'utf8')
test('preview/removal/refresh permission must not discard the retained content draft',()=>{
 assert.match(source,/const allowDraftBoundary = \(\) => \(!dirty && !cart\.length\) \|\| window.confirm/)
 assert.match(source,/if \(lock.current \|\| !ready \|\| !allowDraftBoundary\(\)\) return/)
 assert.match(source,/if \(allowDraftBoundary\(\)\) load\(\)/)
 assert.match(source,/if \(allowDraftBoundary\(\)\) propose\(\{ schemaVersion/)
 assert.match(source,/const abandon = \(\) => \{ if \(!allowDraftBoundary\(\)\) return false; setDirty\(false\); return true \}/)
})
