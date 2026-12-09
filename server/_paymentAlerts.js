import { fromFsDoc, partialUpdateWrite } from './_firebaseAdmin.js'

// The people who can actually approve a payment. Kept here rather than imported from the auth module so the
// alert does not depend on a request being in flight.
export const PAYMENT_OWNER_EMAILS = ['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com', 'ahmedgamalhq@gmail.com']

const ownerUids = async ({ base, headers, fetcher, email }) => {
  const response = await fetcher(`${base}:runQuery`, {
    method: 'POST', headers,
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'users' }],
      where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
      limit: 1
    } })
  })
  if (!response.ok) return []
  const rows = await response.json().catch(() => [])
  return (Array.isArray(rows) ? rows : []).map(row => row?.document).filter(Boolean).map(fromFsDoc)
    .map(user => user.uid).filter(uid => typeof uid === 'string' && uid.length > 0)
}

// A proof landing with nobody told is the failure this exists to stop. It runs after the request is committed and
// never fails the submission: a missing alert costs a delay, a failed submission costs the user their payment.
export async function notifyOwnersOfProof({ base, projectId, headers, requestId, email, planLabel, amount, currency, fetcher = fetch }) {
  try {
    const root = `projects/${projectId}/databases/(default)/documents`
    const writes = []
    for (const ownerEmail of PAYMENT_OWNER_EMAILS) {
      for (const uid of await ownerUids({ base, headers, fetcher, email: ownerEmail })) {
        writes.push(partialUpdateWrite(`${root}/messages/payment_proof_${requestId}_${uid}`, {
          toUids: [uid], title: 'إثبات دفع جديد مستني مراجعتك',
          body: `${email || 'مستخدم'} رفع إثبات ${planLabel || ''} (${amount} ${currency}). رقم الطلب ${requestId}.`,
          kind: 'notification', targetTab: 'promos', from: 'payment', ts: new Date().toISOString()
        }, { exists: false }))
      }
    }
    if (!writes.length) return { notified: 0 }
    const committed = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
    return { notified: committed.ok ? writes.length : 0 }
  } catch {
    return { notified: 0 }
  }
}
