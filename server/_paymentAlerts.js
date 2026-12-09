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
export async function notifyOwnersOfProof({ base, projectId, headers, requestId, round = 'first', kind = 'proof', email, planLabel, amount, currency, fetcher = fetch }) {
  try {
    const root = `projects/${projectId}/databases/(default)/documents`
    // One message per round, not one per request: a member answering a completion request is a second piece of
    // news about the same request, and reusing the first message's id made the write collide and take the whole
    // batch down with it, so nobody heard about the answer at all.
    const roundKey = String(round || 'first').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'first'
    const isReply = kind === 'reply'
    const writes = []
    const told = new Set()
    for (const ownerEmail of PAYMENT_OWNER_EMAILS) {
      for (const uid of await ownerUids({ base, headers, fetcher, email: ownerEmail })) {
        // Two addresses that resolve to the same account must not produce the same document twice: the second
        // write would fail the whole commit and the alert would reach nobody.
        if (told.has(uid)) continue
        told.add(uid)
        writes.push(partialUpdateWrite(`${root}/messages/payment_proof_${requestId}_${roundKey}_${uid}`, {
          toUids: [uid], title: isReply ? 'إثبات استكمال مستني مراجعتك' : 'إثبات دفع جديد مستني مراجعتك',
          body: isReply
            ? `${email || 'مستخدم'} بعت إثبات استكمال لطلب ${planLabel || ''} (${amount} ${currency}). رقم الطلب ${requestId}.`
            : `${email || 'مستخدم'} رفع إثبات ${planLabel || ''} (${amount} ${currency}). رقم الطلب ${requestId}.`,
          kind: 'notification', targetTab: 'promos', from: 'payment', ts: new Date().toISOString()
        }, { exists: false }))
      }
    }
    if (!writes.length) return { notified: 0 }
    const committed = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
    if (committed.ok) return { notified: writes.length }
    // One message that already exists fails the whole batch. Retrying the writes one by one still tells the
    // owners who have not heard about this round yet.
    let delivered = 0
    for (const write of writes) {
      try {
        const single = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) })
        if (single.ok) delivered += 1
      } catch {}
    }
    return { notified: delivered }
  } catch {
    return { notified: 0 }
  }
}
