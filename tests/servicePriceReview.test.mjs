import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {sameService} from '../src/admin/serviceEditor.js'
test('price review binds complete displayed record, including identity and evidence, not only unchanged amounts',()=>{
 const old={name:'A',fees:[{label:'fee',price:'10'}],checkedFields:['fees'],custom:{retained:true}}
 assert.equal(sameService(old,structuredClone(old)),true)
 for(const next of [{...old,name:'B'},{...old,checkedFields:[]},{...old,custom:{retained:false}},null])assert.equal(sameService(old,next),false)
})
test('price save is separate from proposal, retains draft protection and freezes approved target',()=>{
 const source=fs.readFileSync(new URL('../src/AdminPrices.jsx',import.meta.url),'utf8')
 assert.match(source,/useAdminDraftProtection\(dirty,saving\)/)
 assert.match(source,/onClick=\{propose\}/)
 assert.match(source,/onConfirm=\{save\}/)
 assert.match(source,/sameService\(fresh,approved.expected\)/)
 assert.match(source,/doc\(db,'services',approved.id\)/)
 assert.match(source,/target:approved.id/)
 assert.match(source,/confirmDisabled=\{saving\|\|!!reviewError\}/)
})
