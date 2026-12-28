// The preview handshake for a push campaign: the hash of exactly what goes out.
//
// 28 Dec 2026 (main, on Ahmed's rule): no campaign leaves the dashboard without the sender having seen it, and no
// campaign goes to every device by default. The server recomputes this same string from the request it receives, so a
// message that was edited after the preview is refused instead of sent.
//
// The function is duplicated from api/notify.js on purpose: the browser bundle must not pull the server's Firebase
// admin code in. tests/notifyPreviewHash.test.mjs asserts the two produce the same value for the same message.
export const MIN_NOTIFY_BODY = 12

export function previewHashOf({ title, body, targetTab = '', all = false, uids = [] }) {
  const targets = all ? 'all' : [...new Set((Array.isArray(uids) ? uids : []).map(String))].sort().join(',')
  const text = [String(title || ''), String(body || ''), String(targetTab || ''), targets].join('\n')
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0
  }
  return `p${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`
}
