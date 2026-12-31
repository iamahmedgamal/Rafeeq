// TellMeToo's own server, called straight from this page. Nothing passes through Rafeeq's API: a reported message is
// private text, and the only two places it should ever be are TellMeToo's database and the moderator's screen.
//
// The same origin has to be in connect-src in public/_headers or the browser refuses the call
// (tests/tellmetooDesk.test.mjs fails if the two disagree).
export const ORIGIN = 'https://tellmetoo.ahmedgamalhq.workers.dev'

const LOCAL = import.meta.env?.DEV ? import.meta.env.VITE_TELLMETOO_ORIGIN : ''
export const apiOrigin = LOCAL || ORIGIN
// Where people see their pages. Links go here; calls go to the server above.
export const siteOrigin = LOCAL || 'https://tellmetoo.pages.dev'

const WORDS = {
  sign_in: 'الجلسة خلصت. اعمل تحديث للصفحة وادخل تاني.',
  not_staff: 'حسابك مش متضاف لمشرفين TellMeToo.',
  no_such_user: 'مفيش حساب بالاسم ده في TellMeToo.',
  slow_down: 'طلبات كتير ورا بعض. استنى دقيقة وجرّب.',
  read_only: 'دي نسخة معاينة، والقرارات بتتاخد من اللوحة الأصلية بس.',
  handle_taken: 'اللينك ده مع حد تاني.',
  bad_handle: 'اللينك من 2 لـ24 حرف إنجليزي أو رقم، وممكن نقطة أو _.',
  bad_name: 'الاسم لازم يبقى من حرف لـ40 حرف.',
  bad_prompt: 'السؤال أقصاه 100 حرف.',
  bad_words: 'الكلمات أقصاها 300، والكلمة أقصاها 40 حرف.',
  bad_notice: 'الإعلان أقصاه 200 حرف في كل لغة.',
  bad_bio: 'النبذة أقصاها 160 حرف.',
  bad_note: 'اكتب من حرف لـ500 حرف.',
  bad_headline: 'الجملة أقصاها 60 حرف في كل لغة.',
  bad_themes: 'لازم يفضل لون واحد على الأقل.',
  bad_giftItems: 'سيب هدية واحدة على الأقل، والسعر رقم صحيح.',
  bad_coinPacks: 'الباقات أقصاها 8، وكل باقة ليها اسم وعدد عملات.',
  not_enough: 'رصيده أقل من كده.',
  bad_number: 'الرقم بره الحدود المسموحة.',
  bad_title: 'العنوان من حرف لـ50 حرف.',
  bad_link: 'اللينك لازم يكون جوه التطبيق.',
  sent_already: 'نفس الإشعار اتبعت من شوية.',
  bad_time: 'الميعاد لازم يكون بعد دلوقتي، وفي خلال 60 يوم.',
  bad_bank_question: 'السؤال من حرف لـ140 حرف في كل لغة.',
  question_exists: 'السؤال ده موجود قبل كده.',
  nothing_lost: 'مفيش ستريك ضايع يرجع.',
  poll_closed: 'التصويت مقفول من قبل كده.',
  not_allowed: 'الجزء ده مش من صلاحياتك.',
  owner_only: 'الحاجة دي لصاحب التطبيق بس.',
  bad_email: 'الإيميل مش مكتوب صح.',
  is_owner: 'الإيميل ده معاه كل الصلاحيات أصلًا.',
  bad_parts: 'اختار حاجة واحدة على الأقل.',
  bad_group: 'المجموعة دي مش موجودة.',
  no_such_version: 'محدش عنده النسخة دي لسه، ولو اتطلبت التطبيق هيقفل عند الكل.',
  bad_picture: 'الملف ده مش صورة نعرف نفتحها.',
  too_large: 'الصورة كبيرة. جرّب صورة تانية.',
  official_exists: 'التطبيق له حساب رسمي واحد بس، وموجود بالفعل.',
  bad_support: 'الرد من حرف لـ1000 حرف.',
  bad_client: 'الـClient ID لازم يخلص بـ apps.googleusercontent.com، والـsecret من غير مسافات.',
  no_client: 'حط الـClient ID والـsecret الأول.',
  not_linked: 'الإيميل مش مربوط. اربطه الأول من فوق.',
  no_email: 'الحساب ده مالوش إيميل متسجل.',
  no_test: 'الاختبار المقفول لسه مابدأش. ابدأه من الرئيسية.',
  nobody: 'مفيش حد يتبعتله.',
  bad_address: 'فيه إيميل مكتوب غلط. كل إيميل في سطر، و50 بالكتير.',
  bad_subject: 'العنوان من حرف لـ120 حرف.',
  bad_text: 'الكلام فاضي أو أطول من المسموح.',
  mail_limit: 'كده هتعدّي عدد الإيميلات المسموح النهارده. زوّده من تحت أو استنى لبكرة.',
  closed_already: 'الكلام ده مقفول من قبل كده.',
  bad_question: 'السؤال أقصاه 100 حرف في كل لغة.',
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
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': body instanceof Blob ? body.type : 'application/json' } : {}) },
        body: body && !(body instanceof Blob) ? JSON.stringify(body) : body,
      })
    } catch {
      throw failure('offline')
    }
    const data = await response.json().catch(() => null)
    if (!response.ok || !data) throw failure(data?.error || 'try_later')
    return data
  }
  // TellMeToo's own list of staff is by account number, so someone who is refused needs to be able to read theirs.
  const myId = async () => {
    try {
      return JSON.parse(atob((await getToken()).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''
    } catch {
      return ''
    }
  }
  return {
    myId,
    summary: () => call('GET', '/summary'),
    // A child at risk may be waiting behind fifty older reports, so those are asked for by name.
    urgent: () => call('GET', '/reports?status=open&reason=minor'),
    reports: (status, cursor) => call('GET', `/reports?${query({ status, cursor })}`),
    decide: (id, decision, network) => call('POST', `/reports/${id}`, network ? { decision, network } : { decision }),
    reportsOf: (uid, status, cursor) => call('GET', `/reports?${query({ status, uid, cursor })}`),
    search: (q, smart) => call('GET', `/search?${query({ q, smart: smart ? '' : '0' })}`),
    users: (q, status, sort, cursor) => call('GET', `/users?${query({ q, status, sort, cursor })}`),
    user: id => call('GET', `/users/${encodeURIComponent(id)}`),
    editUser: (id, changes) => call('PATCH', `/users/${encodeURIComponent(id)}`, changes),
    signOutUser: id => call('POST', `/users/${encodeURIComponent(id)}/signout`, {}),
    deleteUser: (id, confirm) => call('DELETE', `/users/${encodeURIComponent(id)}`, { confirm }),
    follows: (id, side, cursor) => call('GET', `/users/${encodeURIComponent(id)}/${side}?${query({ cursor })}`),
    published: (id, cursor) => call('GET', `/users/${encodeURIComponent(id)}/published?${query({ cursor })}`),
    activity: id => call('GET', `/users/${encodeURIComponent(id)}/activity`),
    devices: id => call('GET', `/users/${encodeURIComponent(id)}/devices`),
    endDevice: (id, device) => call('DELETE', `/users/${encodeURIComponent(id)}/devices/${device}`),
    waiting: (id, cursor) => call('GET', `/users/${encodeURIComponent(id)}/waiting?${query({ cursor })}`),
    notes: id => call('GET', `/users/${encodeURIComponent(id)}/notes`),
    addNote: (id, kind, text) => call('POST', `/users/${encodeURIComponent(id)}/notes`, { kind, text }),
    dropNote: note => call('DELETE', `/notes/${note}`),
    overview: days => call('GET', `/overview?days=${days}`),
    answers: (sort, pics, cursor) => call('GET', `/answers?${query({ sort, pics: pics ? 1 : 0, cursor })}`),
    unpublish: id => call('POST', `/messages/${id}/unpublish`, {}),
    markTest: (id, test) => call('POST', `/users/${encodeURIComponent(id)}/test`, { test }),
    likers: id => call('GET', `/answers/${id}/likes`),
    notices: cursor => call('GET', `/notices?${query({ cursor })}`),
    notify: notice => call('POST', '/notices', notice),
    unplan: id => call('DELETE', `/planned/${id}`),
    held: cursor => call('GET', `/held?${query({ cursor })}`),
    decideHeld: (id, decision) => call('POST', `/held/${id}`, { decision }),
    polls: (uid, cursor) => call('GET', `/polls?${query({ uid, cursor })}`),
    closePoll: id => call('POST', `/polls/${id}/close`, {}),
    dropPoll: id => call('DELETE', `/polls/${id}`),
    talks: (state, cursor) => call('GET', `/support?${query({ state, cursor })}`),
    talk: id => call('GET', `/users/${encodeURIComponent(id)}/support`),
    answerTalk: (id, what) => call('POST', `/users/${encodeURIComponent(id)}/support`, what),
    crashes: state => call('GET', `/crashes?${query({ state })}`),
    markCrash: (id, fixed) => call('PATCH', `/crashes/${id}`, { fixed }),
    versions: () => call('GET', '/versions'),
    groups: () => call('GET', '/notices/groups'),
    team: () => call('GET', '/team'),
    saveModerator: person => call('POST', '/team', person),
    dropModerator: email => call('DELETE', '/team', { email }),
    pictures: cursor => call('GET', `/pics?${query({ cursor })}`),
    decidePicture: (id, decision) => call('POST', `/pics/${id}`, { decision }),
    dropPicture: id => call('DELETE', `/messages/${id}/pic`),
    setAvatar: (id, blob) => call('POST', `/users/${encodeURIComponent(id)}/avatar`, blob),
    makeOfficial: account => call('POST', '/official', account),
    coins: () => call('GET', '/coins'),
    coinMoves: cursor => call('GET', `/coins/moves?${query({ cursor })}`),
    wallet: (id, cursor) => call('GET', `/users/${encodeURIComponent(id)}/coins?${query({ cursor })}`),
    giveCoins: (id, delta) => call('POST', `/users/${encodeURIComponent(id)}/coins`, { delta }),
    stopBoost: (id, refund) => call('POST', `/boosts/${id}/stop`, { refund }),
    usage: () => call('GET', '/usage'),
    testing: () => call('GET', '/testing'),
    mail: () => call('GET', '/mail'),
    mailClient: (id, secret) => call('POST', '/mail/client', { id, secret }),
    mailStart: () => call('POST', '/mail/start'),
    mailSend: what => call('POST', '/mail/send', what),
    mailUnlink: () => call('DELETE', '/mail'),
    questions: (q, kind, live, cursor) => call('GET', `/questions?${query({ q, kind, live, cursor })}`),
    addQuestions: items => call('POST', '/questions', { items }),
    editQuestion: (id, changes) => call('PATCH', `/questions/${id}`, changes),
    dropQuestion: id => call('DELETE', `/questions/${id}`),
    setStreak: (id, change) => call('POST', `/users/${encodeURIComponent(id)}/streak`, change),
    unsend: id => call('DELETE', `/notices/${id}`),
    bans: cursor => call('GET', `/bans?${query({ cursor })}`),
    unban: id => call('DELETE', `/bans/${encodeURIComponent(id)}`),
    settings: () => call('GET', '/settings'),
    saveSettings: changes => call('PATCH', '/settings', changes),
    log: (cursor, uid, only) => call('GET', `/log?${query({ cursor, uid, ...only })}`),
  }
}
