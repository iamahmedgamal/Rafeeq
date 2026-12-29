// TellMeToo's own server, called straight from this page. Nothing passes through Rafeeq's API: a reported message is
// private text, and the only two places it should ever be are TellMeToo's database and the moderator's screen.
//
// ORIGIN stays empty until TellMeToo is deployed; while it is empty the section shows the written state page. The day
// it is filled in, the same origin has to be added to connect-src in public/_headers or the browser refuses the call
// (tests/tellmetooDesk.test.mjs fails if the two disagree).
export const ORIGIN = ''

const LOCAL = import.meta.env?.DEV ? import.meta.env.VITE_TELLMETOO_ORIGIN : ''
export const apiOrigin = LOCAL || ORIGIN

const WORDS = {
  sign_in: 'الجلسة خلصت. اعمل تحديث للصفحة وادخل تاني.',
  not_staff: 'حسابك مش متضاف لمشرفين TellMeToo.',
  slow_down: 'طلبات كتير ورا بعض. استنى دقيقة وجرّب.',
  read_only: 'دي نسخة معاينة، والقرارات بتتاخد من اللوحة الأصلية بس.',
  offline: 'مش عارفين نوصل لسيرفر TellMeToo.',
}
export const explain = error => WORDS[error?.code] || 'حصلت مشكلة في سيرفر TellMeToo. جرّب تاني.'

const failure = code => Object.assign(new Error(code), { code })

export function createDesk({ origin, getToken, readOnly = false, fetcher = (...args) => fetch(...args) }) {
  async function call(method, path, body) {
    if (method !== 'GET' && readOnly) throw failure('read_only')
    const token = await getToken().catch(() => null)
    if (!token) throw failure('sign_in')
    let response
    try {
      response = await fetcher(`${origin}/api/desk${path}`, {
        method,
        credentials: 'omit',
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      })
    } catch {
      throw failure('offline')
    }
    const data = await response.json().catch(() => null)
    if (!response.ok || !data) throw failure(data?.error || 'try_later')
    return data
  }
  return {
    summary: () => call('GET', '/summary'),
    // A child at risk may be waiting behind fifty older reports, so those are asked for by name.
    urgent: () => call('GET', '/reports?status=open&reason=minor'),
    reports: (status, cursor) => call('GET', `/reports?status=${status}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
    decide: (id, decision) => call('POST', `/reports/${id}`, { decision }),
  }
}
