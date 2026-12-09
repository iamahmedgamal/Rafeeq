// Barcode that is not in the bundled directory: send ONLY the code number, once per device per code.
// The document id is the SHA-256 of the code, so every device that scans the same unknown code
// writes the same single document (create-only in firestore.rules). No uid, no device id, no name.
export const BARCODE_MISS_KEY = 'rfq_bc_miss_sent'
export const BARCODE_MISS_MAX_REMEMBERED = 200
export const validMissCode = code => /^\d{8,14}$/.test(String(code || ''))

export function readSentMisses(storage = typeof localStorage === 'undefined' ? null : localStorage) {
  try { const v = JSON.parse(storage?.getItem(BARCODE_MISS_KEY) || '[]'); return Array.isArray(v) ? v.filter(validMissCode) : [] } catch { return [] }
}
export function rememberMiss(code, storage = typeof localStorage === 'undefined' ? null : localStorage) {
  if (!storage || !validMissCode(code)) return
  const next = [...readSentMisses(storage).filter(c => c !== code), code].slice(-BARCODE_MISS_MAX_REMEMBERED)
  try { storage.setItem(BARCODE_MISS_KEY, JSON.stringify(next)) } catch {}
}
export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}
// The screen's state for a report result: the send says 'skipped' when this device already sent the
// code, and the card says 'already' for that. One mapping, so the call sites cannot drift apart.
export const missReportState = result => result === 'sent' ? 'sent' : result === 'skipped' ? 'already' : result === 'signin' ? 'signin' : 'failed'

// The state for a report the person did not ask for. They pressed nothing, so a failure - or a sign-in
// prompt - would be noise about something they never started: the screen stays quiet and keeps the
// one-tap button. Only a send that landed says so, and a failure speaks only after a press the person made.
export const silentAutoReportState = result => {
  const next = missReportState(result)
  return next === 'failed' || next === 'signin' ? '' : next
}

// Returns 'sent' | 'skipped' | 'signin' | 'failed'. Never throws.
// 'skipped' means this device already sent this code. 'signin' means the queue only takes a real
// account, so the screen must ask for sign-in instead of claiming the code went anywhere.
export async function reportBarcodeMiss(code, { storage, send, getUser } = {}) {
  if (!validMissCode(code)) return 'skipped'
  if (readSentMisses(storage).includes(code)) return 'skipped'
  try {
    const id = await sha256Hex(code)
    if (send) await send(id, code)
    else {
      const user = getUser ? await getUser() : await (await import('../firebase')).ensureAuth()
      if (!user || user.isAnonymous) return 'signin'
      const [{ doc, setDoc, serverTimestamp }, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')])
      await setDoc(doc(db, 'barcodeMisses', id), { gtin: code, ts: serverTimestamp() })
    }
    rememberMiss(code, storage)
    return 'sent'
  } catch (error) {
    // An existing document (already reported by another device) is rejected by the create-only rule: that is a success.
    if (error?.code === 'permission-denied') { rememberMiss(code, storage); return 'skipped' }
    return 'failed'
  }
}
