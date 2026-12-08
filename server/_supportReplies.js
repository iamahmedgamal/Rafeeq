import crypto from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite, toFsDoc } from './_firebaseAdmin.js'

// Caller must first authorize the existing tickets permission. No customer-visible edit metadata is written.
export async function editSupportReply({ base, headers, projectId, actor, ticketId, messageId, text, expectedText, nowIso, fetcher = fetch }) {
  const fail = (status, error) => ({ status, body: { error } })
  if (!actor?.ok || !actor.email) return fail(403, 'غير مسموح بتعديل الرد.')
  if (!isSafeId(ticketId) || !isSafeId(messageId)) return fail(400, 'بيانات المحادثة غير صالحة.')
  if (typeof text !== 'string' || !text.trim() || text.trim().length > 900 || typeof expectedText !== 'string') return fail(400, 'اكتب رداً من حرف إلى 900 حرف.')
  const path = `tickets/${ticketId}`, messagePath = `${path}/thread/${messageId}`
  const [ticketResponse, messageResponse] = await Promise.all([fetcher(`${base}/${path}`, { headers }), fetcher(`${base}/${messagePath}`, { headers })])
  if (!ticketResponse.ok || !messageResponse.ok) return fail(ticketResponse.status === 404 || messageResponse.status === 404 ? 404 : 503, 'تعذر تحميل المحادثة أو الرد. مفيش تعديل اتحفظ.')
  const [ticketRaw, messageRaw] = await Promise.all([ticketResponse.json(), messageResponse.json()])
  const ticket = fromFsDoc(ticketRaw), message = fromFsDoc(messageRaw)
  if (message.by !== 'staff' || typeof message.staff !== 'string' || message.staff.toLowerCase() !== actor.email.toLowerCase()) return fail(403, 'تقدر تعدّل ردودك المسجلة باسم حسابك فقط.')
  if (message.text !== expectedText) return fail(409, 'الرد اتغير بعد ما فتحته. احتفظ بنصك، واقفل التعديل وافتحه تاني عشان تراجع آخر نسخة.')
  const nextText = text.trim()
  if (nextText === message.text) return { status: 200, body: { ok: true, unchanged: true } }
  if (!messageRaw.updateTime) return fail(409, 'تعذر تأكيد نسخة الرد. حمّل المحادثة تاني.')
  const name = p => `projects/${projectId}/databases/(default)/documents/${p}`
  const writes = [partialUpdateWrite(name(messagePath), { text: nextText }, { updateTime: messageRaw.updateTime })]
  // Update the list preview only if this is still the latest message and staff owns that preview.
  if (ticket.lastBy === 'staff') {
    const latestResponse = await fetcher(`${base}/${path}:runQuery`, { method: 'POST', headers, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'thread' }], orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }], limit: 1 } }) })
    if (!latestResponse.ok) return fail(503, 'تعذر تأكيد آخر رد. مفيش تعديل اتحفظ.')
    const latest = (await latestResponse.json()).find(row => row.document)?.document
    if (latest?.name === name(messagePath)) {
      if (!ticketRaw.updateTime) return fail(409, 'تعذر تأكيد نسخة المحادثة.')
      writes.push(partialUpdateWrite(name(path), { lastReply: nextText }, { updateTime: ticketRaw.updateTime }))
    }
  }
  // Existing append-only auditLog is readable only by owner/superadmin, not ticket customers.
  writes.push({ currentDocument: { exists: false }, update: { name: name(`auditLog/${crypto.randomUUID()}`), fields: { ...toFsDoc({ by: actor.email, action: 'edit_support_reply', ticketId, messageId, previousText: message.text, nextText }), ts: { timestampValue: nowIso } } } })
  const saved = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (!saved.ok) {
    const reason = (await saved.json().catch(() => ({}))).error?.status
    const conflict = [409, 412].includes(saved.status) || ['FAILED_PRECONDITION', 'ABORTED', 'ALREADY_EXISTS'].includes(reason)
    return fail(conflict ? 409 : 503, 'الرد ما اتحفظش. ممكن يكون اتغير، راجع آخر نسخة وحاول تاني.')
  }
  return { status: 200, body: { ok: true } }
}
