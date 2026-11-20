import { createHash } from 'node:crypto'
import { fromFsDoc, partialUpdateWrite, toFsDoc } from './_firebaseAdmin.js'

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

export function paymentSubmissionKey(proof) {
  // Account scope avoids disclosing whether another user has submitted the same reference.
  const ref = proof.txRef.trim().toLowerCase()
  const identifiers = ref ? ['reference', ref] : proof.submissionId ? ['attempt', proof.submissionId]
    : ['legacy', proof.days, proof.amount, proof.payerAccount.toLowerCase(), proof.createdAt.slice(0, 10)]
  return 'PAY-' + digest([proof.uid, proof.method, ...identifiers]).slice(0, 32).toUpperCase()
}

export async function savePaymentSubmission({ base, headers, proof, fetcher = fetch, projectId }) {
  const requestId = paymentSubmissionKey(proof)
  const path = `${base}/paymentRequests/${requestId}`
  const { receiptData, submissionId, ...details } = proof
  const payload = { ...details, requestId, status: 'pending', delivered: false, hasReceipt: Boolean(receiptData) }
  const root = `projects/${projectId}/databases/(default)/documents`
  const written = receiptData ? await fetcher(base + ':commit', {
    method:'POST', headers, body:JSON.stringify({writes:[
      partialUpdateWrite(`${root}/paymentRequests/${requestId}`, payload, { exists:false }),
      partialUpdateWrite(`${root}/paymentReceipts/${requestId}`, { uid:proof.uid, data:receiptData }, { exists:false })
    ]})
  }) : await fetcher(path + '?currentDocument.exists=false', {
    method: 'PATCH', headers, body: JSON.stringify({ fields: toFsDoc(payload) })
  })
  if (written.ok) return { status: 200, requestId }
  const failure = await written.json().catch(() => ({}))
  if (written.status === 409 || ['ALREADY_EXISTS', 'FAILED_PRECONDITION'].includes(failure.error?.status)) {
    const previous = await fetcher(path, { headers })
    if (previous.ok) {
      const fields = fromFsDoc(await previous.json())
      if (fields.uid === proof.uid && fields.days === proof.days && fields.amount === proof.amount &&
          fields.payerAccount?.toLowerCase() === proof.payerAccount.toLowerCase() &&
          fields.txRef?.toLowerCase() === proof.txRef.toLowerCase() && !fields.accountDeletedAt) {
        return { status: 200, requestId, duplicate: true }
      }
      return { status: 409, error: 'المرجع ده مرتبط بطلب سابق. راجع الطلبات أو كلم الدعم قبل الإرسال تاني.' }
    }
  }
  return { status: 503, error: 'حفظ طلب الدفع ما اتأكدش. جرّب تاني بنفس البيانات.' }
}
