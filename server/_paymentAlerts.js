import { fromFsDoc, partialUpdateWrite } from './_firebaseAdmin.js'
import { ROOT_OWNER_EMAILS, listOwnerEmails } from './_ownerGrants.js'

// The people who can actually approve a payment. Kept here rather than imported from the auth module so the
// alert does not depend on a request being in flight.
// Kept as a name for the root owners, who are always on the list: a caller that wants the current holders asks
// listOwnerEmails, which adds the active grants to these three.
export const PAYMENT_OWNER_EMAILS = ROOT_OWNER_EMAILS

// The alert goes to whoever holds owner authority now: the root addresses plus every active grant, resolved by the
// shared reader instead of a second copy of the three addresses that could drift from the rules.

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
  return (Array.isArray(rows) ? rows : []).map(row => row?.document).filter(Boolean).map(document => {
    // fromFsDoc returns the stored fields only, and the account id is the document id (users/{uid}), not a field.
    const stored = fromFsDoc(document).uid
    return typeof stored === 'string' && stored ? stored : String(document.name || '').split('/').pop()
  }).filter(uid => typeof uid === 'string' && uid.length > 0)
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
    for (const ownerEmail of await listOwnerEmails({ base, headers, fetcher })) {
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
