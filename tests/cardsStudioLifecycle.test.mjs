import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminCardsStudio.jsx',import.meta.url),'utf8')
test('cards studio protects dirty navigation and locks all draft controls during loading or commit review',()=>{
 // Re-pinned 09/12/2026: the leave guard takes a real save, not a load. A tab that is still fetching raised a save
 // alert and refused the tab click; the controls below still lock while loading, which is what this screen needs.
 assert.match(source,/useAdminDraftProtection\(dirty,busy\)/)
 assert.doesNotMatch(source,/useAdminDraftProtection\(dirty,busy\|\|loading\)/)
 assert.match(source,/<fieldset disabled=\{busy\|\|loading\|\|!!review\}/)
 assert.match(source,/if\(abandon\(true\)\)/)
 assert.match(source,/const choose=row=>\{if\(abandon\(\)\)/)
})
test('cards studio sends captured review and daily-only save cannot clear independent card draft',()=>{
 assert.match(source,/const approved=review/)
 assert.match(source,/baseVersion:approved.baseVersion/)
 assert.match(source,/value:approved.value/)
 assert.match(source,/if\(!approved.onlyDaily\)\{setDraft\(empty\)/)
 assert.match(source,/confirmDisabled=\{busy\|\|!!reviewError\}/)
 assert.match(source,/lock.current=true/)
})
