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
  handle_taken: 'اللينك ده متاخد، أو كان بتاع حد ولسه محجوز.',
  bad_handle: 'اللينك لازم يبقى من 3 لـ24 حرف إنجليزي أو رقم، وممكن نقطة أو _ في النص.',
  bad_name: 'الاسم لازم يبقى من حرف لـ40 حرف.',
  bad_prompt: 'السؤال أقصاه 100 حرف.',
  bad_words: 'الكلمات أقصاها 300، والكلمة أقصاها 40 حرف.',
  bad_notice: 'الإعلان أقصاه 200 حرف في كل لغة.',
  confirm_handle: 'اللينك اللي كتبته مش مطابق.',
  not_found: 'مش موجود. ممكن يكون اتمسح.',
  offline: 'مش عارفين نوصل لسيرفر TellMeToo.',
}
export const explain = error => WORDS[error?.code] || 'حصلت مشكلة في سيرفر TellMeToo. جرّب تاني.'

const query = fields => new URLSearchParams(Object.entries(fields).filter(([, value]) => value)).toString()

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
    reports: (status, cursor) => call('GET', `/reports?${query({ status, cursor })}`),
    decide: (id, decision, network) => call('POST', `/reports/${id}`, network ? { decision, network } : { decision }),
    reportsOf: (uid, status, cursor) => call('GET', `/reports?${query({ status, uid, cursor })}`),
    users: (q, status, cursor) => call('GET', `/users?${query({ q, status, cursor })}`),
    user: id => call('GET', `/users/${encodeURIComponent(id)}`),
    editUser: (id, changes) => call('PATCH', `/users/${encodeURIComponent(id)}`, changes),
    signOutUser: id => call('POST', `/users/${encodeURIComponent(id)}/signout`, {}),
    deleteUser: (id, confirm) => call('DELETE', `/users/${encodeURIComponent(id)}`, { confirm }),
    follows: (id, side, cursor) => call('GET', `/users/${encodeURIComponent(id)}/${side}?${query({ cursor })}`),
    published: (id, cursor) => call('GET', `/users/${encodeURIComponent(id)}/published?${query({ cursor })}`),
    unpublish: id => call('POST', `/messages/${id}/unpublish`, {}),
    bans: cursor => call('GET', `/bans?${query({ cursor })}`),
    unban: id => call('DELETE', `/bans/${encodeURIComponent(id)}`),
    settings: () => call('GET', '/settings'),
    saveSettings: changes => call('PATCH', '/settings', changes),
    daily: days => call('GET', `/daily?days=${days}`),
    log: cursor => call('GET', `/log?${query({ cursor })}`),
  }
}
