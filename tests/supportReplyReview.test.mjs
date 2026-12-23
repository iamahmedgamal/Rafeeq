import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const s=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('support reply review captures recipient and words and guards draft navigation',()=>{
 // 23 Dec 2026: the review now opens with its own id, because the notification's idempotency key is built from
 // it - without one every reply sent «reply-undefined» and the second reply to anyone lost its notification.
 assert.match(s,/setReplyReview\(\{id:[^,]+,ticketId:cur.id,uid:cur.uid\|\|'',status:cur.status\|\|'open',name:/)
 assert.match(s,/idempotencyKey:`reply-\$\{approved\.id\}`/)
 assert.match(s,/text:draft.trim\(\)/);assert.match(s,/approved.ticketId!==cur\?\.id/)
 assert.match(s,/review:approved,actor:/);assert.match(s,/uids:\[approved.uid\]/)
 assert.match(s,/useAdminDraftProtection\(replyDirty\|\|!!replyReview\|\|!!stateReview\|\|!!editReview,busy\)/)
 assert.match(s,/if\(lock.current\|\|pageLock.current\|\|!abandonReply\(\)\)return/)
 assert.match(s,/onClick=\{proposeReply\}/);assert.match(s,/confirmText=\{at\('تأكيد إرسال الرد'\)\}/)
})
