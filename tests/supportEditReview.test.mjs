import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('support sent reply edits capture identity before review and guard draft replacement',()=>{
 assert.ok(source.includes('ticketId:current.ticketId,messageId:current.id,text:current.text,expectedText:current.expectedText'))
 assert.ok(source.includes('onConfirm={saveEdit}'))
 assert.ok(source.includes('setEditReview({...editing,text:editing.text.trim(),ticketId:cur.id'))
 assert.ok(source.includes('!busy&&!replyReview&&!stateReview&&!editReview'))
 assert.ok(source.includes('فيه تعديل رد غير محفوظ. تتجاهله وتعدل رد تاني؟'))
 assert.ok(source.includes('تتجاهل تعديل الرد غير المحفوظ؟'))
})
