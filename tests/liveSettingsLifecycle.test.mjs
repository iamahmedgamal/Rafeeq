import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8')
test('live settings preview is bound to exact draft and controls/navigation lock while source or commit pending',()=>{
 assert.match(source,/previewCurrent=preview===signature/)
 assert.match(source,/!previewCurrent\} onClick=\{\(\)=>propose\(\)\}/)
 assert.match(source,/useAdminDraftProtection\(dirty,busy\|\|loading\)/)
 assert.match(source,/<fieldset disabled=\{busy\|\|loading\|\|!!review\}/)
 assert.match(source,/request!==epoch.current/)
})
test('live settings save uses captured revision/value and history failure is not empty success',()=>{
 assert.match(source,/baseVersion:approved.baseVersion/)
 assert.match(source,/value:approved.value/)
 assert.match(source,/confirmDisabled=\{busy\|\|!!reviewError\}/)
 assert.match(source,/historyState==='ready'&&!history.length/)
 assert.match(source,/historyState==='error'/)
})
