// Builds the payload for an in-app problem report. Pure; the app decides where it is sent.
// The payload carries only fields the Firestore `tickets` create rule accepts (firestore.rules),
// so a caller can spread it straight into addDoc(collection(db,'tickets'), { ...payload, uid, name, email,
// status: 'open', lastBy: 'user', updatedAt: serverTimestamp(), ts: serverTimestamp() }).
export const REPORT_KINDS = [['info', 'غلط في معلومة'], ['bug', 'مشكلة في التطبيق'], ['idea', 'اقتراح']]
export const REPORT_MAX = 900
export const REPORT_MIN = 5
// The report's own fields on a ticket document. Keep this in sync with the tickets create rule.
export const REPORT_TICKET_KEYS = ['text', 'kind', 'appVersion']

export function buildReport({ text = '', kind = 'info', appVersion = '' } = {}) {
  const body = String(text ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (body.length < REPORT_MIN) return { ok: false, reason: 'short' }
  const k = REPORT_KINDS.some(([id]) => id === kind) ? kind : 'info'
  return { ok: true, payload: { text: body.slice(0, REPORT_MAX), kind: k, appVersion: String(appVersion || '').slice(0, 30) } }
}
