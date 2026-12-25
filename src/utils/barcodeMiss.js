// A report about a product: the barcode, once per device per code. The report carries the code and nothing
// else about the product (2026-12-24: the owner took the product name and the app version out of the web
// report, so the policy's account of what is sent is the whole of it). The document id is the
// SHA-256 of the code, so every device that reports the same code writes the same single document
// (create-only in firestore.rules). The document itself holds no uid and no device id, but the server does know
// the sending account from the token: it rate-limits per account and answers rate_limited past the daily cap, and
// the report arrives on its own from the app when a barcode is unknown (native, SuggestionSource.kt:120-150,
// SuggestionSheet.kt:265-289). The policy says exactly that; it used to say the counter was on the device only,
// which was never true (corrected 25 Dec 2026).
export const BARCODE_MISS_KEY = 'rfq_bc_miss_sent'
export const REPORT_NAME_MAX = 80
export const BARCODE_MISS_MAX_REMEMBERED = 200
export const validMissCode = code => /^\d{8,14}$/.test(String(code || ''))

// The product name as the server still accepts it from the native build: one line, trimmed, capped, and
// nothing at all for a value that is not a name. The web report no longer sends a name (2026-12-24), so
// this stays for the app's request body and for the queue rows the app already wrote.
export function reportName(value) {
  const clean = String(value || '').replace(/\s+/g, ' ').trim().slice(0, REPORT_NAME_MAX).trim()
  return clean && !/^[\d\s]+$/.test(clean) ? clean : ''
}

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
    if (send) {
      const id = await sha256Hex(code)
      await send(id, code)
    } else {
      const user = getUser ? await getUser() : await (await import('../firebase')).ensureAuth()
      if (!user || user.isAnonymous) return 'signin'
      // The report goes through the API rather than straight to Firestore: a code is one row with a counter, and
      // only the server can move that counter without letting a client write whatever number it likes.
      const [{ apiUrl }, token] = await Promise.all([import('./apiBase'), user.getIdToken()])
      const response = await fetch(apiUrl('/api/suggestions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ action: 'barcode_miss', gtin: code })
      })
      if (response.status === 401 || response.status === 403) return 'signin'
      if (!response.ok) throw new Error(`barcode-miss-${response.status}`)
    }
    rememberMiss(code, storage)
    return 'sent'
  } catch (error) {
    // An existing document (already reported by another device) is rejected by the create-only rule: that is a success.
    if (error?.code === 'permission-denied') { rememberMiss(code, storage); return 'skipped' }
    return 'failed'
  }
}
