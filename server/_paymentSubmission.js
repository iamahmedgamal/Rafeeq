import { createHash } from 'node:crypto'
import { fromFsDoc, partialUpdateWrite, toFsDoc, updateMaskQuery } from './_firebaseAdmin.js'
import { notifyOwnersOfProof } from './_paymentAlerts.js'

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const DAILY_RECEIPTS = 5

export function paymentReceiptDigest(receiptData) {
  if (typeof receiptData !== 'string') return ''
  const comma = receiptData.indexOf(',')
  if (comma < 0) return ''
  try {
    const bytes = Buffer.from(receiptData.slice(comma + 1), 'base64')
    return bytes.length ? createHash('sha256').update(bytes).digest('hex') : ''
  } catch { return '' }
}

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
  const payload = { ...details, ...(receiptData ? { receiptDigest: paymentReceiptDigest(receiptData) } : {}), requestId, status: 'pending', delivered: false, hasReceipt: Boolean(receiptData) }
  const unavailable = { status:503, error:'حفظ طلب الدفع ما اتأكدش. جرّب تاني بنفس البيانات.' }
  const previousRequest = async () => {
    const previous = await fetcher(path, { headers })
    if (!previous.ok) return null
    const fields = fromFsDoc(await previous.json())
    if (fields.uid === proof.uid && fields.days === proof.days && fields.amount === proof.amount &&
        fields.payerAccount?.toLowerCase() === proof.payerAccount.toLowerCase() &&
        fields.txRef?.toLowerCase() === proof.txRef.toLowerCase() && !fields.accountDeletedAt) {
      return { status:200, requestId, duplicate:true }
    }
    return { status:409, error:'المرجع ده مرتبط بطلب سابق. راجع الطلبات أو كلم الدعم قبل الإرسال تاني.' }
  }
  let written
  if (receiptData) {
    const bucket = 'rateLimits/payment_' + proof.uid
    const root = `projects/${projectId}/databases/(default)/documents`
    const response = await fetcher(`${base}/${bucket}`, { headers })
    if (!response.ok && response.status !== 404) return unavailable
    const raw = response.ok ? await response.json() : null
    const rate = fromFsDoc(raw || {})
    const day = proof.createdAt.slice(0,10)
    const count = rate.day === day ? Number(rate.count) || 0 : 0
    if (count >= DAILY_RECEIPTS) return (await previousRequest()) || {status:429,error:'وصلت للحد اليومي للإيصالات. راجع طلباتك الحالية أو تواصل مع الدعم.'}
    written = await fetcher(base + ':commit', {
      method:'POST', headers, body:JSON.stringify({writes:[
        partialUpdateWrite(`${root}/paymentRequests/${requestId}`, payload, { exists:false }),
        partialUpdateWrite(`${root}/paymentReceipts/${requestId}`, { uid:proof.uid, data:receiptData }, { exists:false }),
        partialUpdateWrite(`${root}/${bucket}`, { day, count:count+1 }, raw ? { updateTime:raw.updateTime } : { exists:false })
      ]})
    })
  } else {
    written = await fetcher(path + '?currentDocument.exists=false', {
      method: 'PATCH', headers, body: JSON.stringify({ fields: toFsDoc(payload) })
    })
  }
  if (written.ok) {
    const alert = await notifyOwnersOfProof({ base, projectId, headers, requestId, email: proof.email, planLabel: proof.planLabel,
      amount: proof.amount, currency: proof.currency, fetcher })
    // The alert is best-effort, so the outcome is written where the health screen can see it: a request that sat
    // unreviewed and was never announced is a warning in its own right, not a silence.
    try {
      await fetcher(`${path}?${updateMaskQuery(['alertedCount', 'alertedAt'])}`, {
        method: 'PATCH', headers,
        body: JSON.stringify({ fields: toFsDoc({ alertedCount: alert.notified, alertedAt: new Date().toISOString() }) })
      })
    } catch {}
    return { status: 200, requestId }
  }
  const failure = await written.json().catch(() => ({}))
  if (written.status === 409 || ['ALREADY_EXISTS', 'FAILED_PRECONDITION', 'ABORTED'].includes(failure.error?.status)) {
    return (await previousRequest()) || unavailable
  }
  return unavailable
}
