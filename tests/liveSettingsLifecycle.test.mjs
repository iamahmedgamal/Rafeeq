import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8')
test('live settings preview is bound to exact draft and controls/navigation lock while source or commit pending',()=>{
 assert.match(source,/previewCurrent=preview===signature/)
 assert.match(source,/!previewCurrent\|\|limitIssues\.length>0\} onClick=\{\(\)=>propose\(\)\}/)
 // Re-pinned 06/12/2026: the entitlement limit guard added its own disabled condition to the publish
 // button. The assertion now pins both conditions, so the lock can only get stronger, never weaker.
 // Re-pinned 09/12/2026: the leave guard takes a real save, not a load, so clicking away during the first second of
 // a load is no longer refused with a save alert. The fieldset below still locks while loading.
 assert.match(source,/useAdminDraftProtection\(dirty,busy\)/)
 assert.doesNotMatch(source,/useAdminDraftProtection\(dirty,busy\|\|loading\)/)
 // Widened on purpose: the fields also lock while the published settings were not read (version===null), so defaults are never editable as if they were current.
 assert.match(source,/<fieldset disabled=\{busy\|\|loading\|\|version===null\|\|!!review\}/)
 assert.match(source,/request!==epoch.current/)
})
test('live settings save uses captured revision/value and history failure is not empty success',()=>{
 assert.match(source,/baseVersion:approved.baseVersion/)
 assert.match(source,/value:approved.value/)
 assert.match(source,/confirmDisabled=\{busy\|\|!!reviewError\}/)
 assert.match(source,/historyState==='ready'&&!history.length/)
 assert.match(source,/historyState==='error'/)
})
