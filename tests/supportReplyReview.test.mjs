import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const s=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('support reply review captures recipient and words and guards draft navigation',()=>{
 assert.match(s,/setReplyReview\(\{ticketId:cur.id,uid:cur.uid\|\|'',status:cur.status\|\|'open',name:/)
 assert.match(s,/text:draft.trim\(\)/);assert.match(s,/approved.ticketId!==cur\?\.id/)
 assert.match(s,/review:approved,actor:/);assert.match(s,/uids:\[approved.uid\]/)
 assert.match(s,/useAdminDraftProtection\(replyDirty\|\|!!replyReview\|\|!!stateReview\|\|!!editReview,busy\)/)
 assert.match(s,/if\(lock.current\|\|pageLock.current\|\|!abandonReply\(\)\)return/)
 assert.match(s,/onClick=\{proposeReply\}/);assert.match(s,/confirmText=\{at\('تأكيد إرسال الرد'\)\}/)
})
