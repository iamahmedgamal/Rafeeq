import { createHash } from 'node:crypto'
import { fromFsDoc, toFsDoc } from './_firebaseAdmin.js'

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

export function paymentSubmissionKey(proof) {
  // Account scope avoids disclosing whether another user has submitted the same reference.
  const ref = proof.txRef.trim().toLowerCase()
  const identifiers = ref ? ['reference', ref] : proof.submissionId ? ['attempt', proof.submissionId]
    : ['legacy', proof.days, proof.amount, proof.payerAccount.toLowerCase(), proof.createdAt.slice(0, 10)]
  return 'PAY-' + digest([proof.uid, proof.method, ...identifiers]).slice(0, 32).toUpperCase()
}

export async function savePaymentSubmission({ base, headers, proof, fetcher = fetch }) {
  const requestId = paymentSubmissionKey(proof)
  const path = `${base}/paymentRequests/${requestId}`
  const payload = { ...proof, requestId, status: 'pending', delivered: false }
  delete payload.submissionId
  const written = await fetcher(path + '?currentDocument.exists=false', {
    method: 'PATCH', headers, body: JSON.stringify({ fields: toFsDoc(payload) })
  })
  if (written.ok) return { status: 200, requestId }
  const details = await written.json().catch(() => ({}))
  if (written.status === 409 || ['ALREADY_EXISTS', 'FAILED_PRECONDITION'].includes(details.error?.status)) {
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
