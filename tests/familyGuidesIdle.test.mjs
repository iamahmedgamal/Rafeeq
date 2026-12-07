import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../src/admin/AdminFamilyGuides.jsx',import.meta.url),'utf8')
test('before any read the family guides screen says nothing was read',()=>{
  assert.match(src,/state==='idle'&&rows\.length===0/)
  assert.match(src,/لسه ما اتقرأش أي إرشاد من الخادم/)
})
test('source link label has no Latin',()=>{
  assert.doesNotMatch(src,/مصدر التعديل HTTPS/)
})
