import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const parent=fs.readFileSync(new URL('../src/admin/AdminServices.jsx',import.meta.url),'utf8')
const child=fs.readFileSync(new URL('../src/admin/ServiceRequestCasesEditor.jsx',import.meta.url),'utf8')
test('nested service case draft participates in parent refresh, remove, history and tab guards',()=>{
 assert.match(parent,/useAdminDraftProtection\(dirty\|\|caseDirty,busy\)/)
 assert.match(parent,/const abandon=\(\)=>!busy&&\(!\(dirty\|\|caseDirty\)\|\|window\.confirm/)
 assert.match(parent,/onClick=\{\(\)=>\{if\(abandon\(\)\)load\(\)\}\}/)
 assert.match(parent,/const remove=row=>\{if\(!abandon\(\)\)return/)
 assert.match(parent,/historyLock\.current\|\|!append&&!approved&&!abandon\(\)/)
})
test('child notifies dirty lifecycle and clears registration on unmount without duplicate parent prompts',()=>{
 assert.match(child,/onDirtyChange\?\.\(dirty\);return\(\)=>onDirtyChange\?\.\(false\)/)
 assert.match(parent,/abandon=\{abandon\} onDirtyChange=\{setCaseDirty\}/)
 assert.match(parent,/onReview=\{\(row,requestCases\)=>\{if\(!abandonMain\(\)\)return/)
})
test('remove reviews saved identity without parsing unfinished replacement logistics',()=>{
 assert.ok(child.indexOf('if(remove){')<child.indexOf('const value='))
 assert.match(child,/if\(!selected\|\|!cases.some\(item=>item.id===selected\)\)throw/)
 assert.match(child,/serviceRequestCasesPatch\(parent,cases.filter\(item=>item.id!==selected\)\)/)
})

test('cross-editor save checks nested draft and history identity shares one approved boundary',()=>{
 assert.match(parent,/const propose=\(\)=>\{if\(!abandonCase\(\)\)return/)
 assert.match(parent,/false,true\)\}catch/)
 assert.ok(!child.includes('useAdminDraftProtection'))
 assert.match(child,/const leave=\(\)=>abandon\(\)/)
})
