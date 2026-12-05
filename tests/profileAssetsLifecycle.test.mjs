import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminProfileAssets.jsx',import.meta.url),'utf8')
test('profile asset editing has dirty-navigation protection and all-controls operation lock',()=>{
 // 05/12/2026: re-pinned to the draft-guard fix (parent ruling 19:53); the old literal asserted the defect.
 assert.match(source,/useAdminDraftProtection\(dirty,busy\)/)
 assert.match(source,/<fieldset disabled=\{busy\|\|loading\|\|!!review\}/)
 assert.match(source,/if\(!file\|\|lock.current\|\|busy\|\|loading\|\|review\)return/)
 assert.match(source,/image\?\.close\(\);lock.current=false/)
})
test('profile asset starter preparation is reviewed before writing and retains independent draft',()=>{
 const prepare=source.slice(source.indexOf('const addStarters'),source.indexOf('const upload'))
 assert.doesNotMatch(prepare,/adminApi\(/)
 assert.match(prepare,/setReview\(\{type:'starters'/)
 assert.match(source,/if\(approved.type!=='starters'\)setDraft\(empty\)/)
 assert.match(source,/baseVersion:approved.baseVersion/)
 assert.match(source,/value:approved.value/)
 assert.match(source,/confirmDisabled=\{busy\|\|!!reviewError\}/)
})
