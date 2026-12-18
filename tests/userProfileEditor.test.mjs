import test from 'node:test'
import assert from 'node:assert/strict'
import { customTagText, customTagPatch } from '../src/admin/userProfileEditor.js'
test('structured tag label is a string in inputs, not an object',()=>{
 assert.equal(customTagText({label:'Helper',bg:'#000000',text:'#FFFFFF'}),'Helper')
 assert.equal(customTagText(null),'');assert.equal(customTagText('Legacy'),'Legacy')
})
test('an unrelated profile save preserves the structured tag label and colors',()=>{
 const previous={label:'Helper',bg:'#AB12CD',text:'#123456'}
 assert.deepEqual(customTagPatch(customTagText(previous),previous),previous)
 assert.deepEqual(customTagPatch('Updated',previous),{...previous,label:'Updated'})
})
test('explicitly clearing a tag removes it; new tags get valid defaults',()=>{
 assert.equal(customTagPatch('  ',{label:'Old'}),null)
 assert.deepEqual(customTagPatch('New',null),{label:'New',bg:'#123F46',text:'#FFFFFF'})
 assert.equal(customTagPatch('x'.repeat(60),{}).label.length,30)
})
test('User360 labels bounded counts as samples and unknown ticket/payment reads as unknown', async()=>{
 const {readFileSync}=await import('node:fs');const source=readFileSync('src/Admin.jsx','utf8')
 // 18 Dec: the «المشاركات في العينة» tile is gone; the posts bound is carried by «تحميل 20 منشور تالي بالهوية».
 assert.match(source,/منشورات المجتمع/);assert.match(source,/20 في الدفعة بترتيب الهوية/);assert.match(source,/getDocsFromServer\(query\(col\('communityPosts'/);assert.match(source,/تأكيد حذف منشور المستخدم/);assert.match(source,/سجل الإدارة يظل محفوظًا/)
 // 18 Dec: Muse's v3 reads the payment count through paymentSummary instead of the raw list, and the tickets row
 // reads the loaded list; both still render an unknown read as unknown, never as zero.
 assert.match(source,/d\.paymentsLoaded\?paymentSummary\.pendingCount:null/);assert.match(source,/d\.ticketsLoaded\?\(d\.tickets\|\|\[\]\)/)
 assert.match(source,/ticketsLoaded:false/);assert.match(source,/ticketsLoaded:true/)
})
