// The copy a person actually receives, kept in one place so the panel can change it without a build.
// The wording is Muse's final text of 16 Dec 2026: a short title that says what happened, one body line that says
// what it is about. Titles 7 and 8 now differ (a post like and a comment like), and the suggestion reward no longer
// prints its raw {type} code at the reader.
//
// Every template keeps a code string in the repo. The panel may store a replacement in
// settings/notificationTemplates; when it has not, or when what it stored is not usable, the code string is what goes
// out. A message that reaches a person never depends on the panel having been right.

// A date in a message is read by a person, in an Arabic sentence, right to left. «2027-01-15» printed there comes
// out as 15-01-2027 to the eye and leaves the reader guessing which number is the day, so the copy spells it.
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
export function notificationDate(value) {
  const text = String(value == null ? '' : value)
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!iso) return text
  const [, year, month, day] = iso
  const monthName = AR_MONTHS[Number(month) - 1]
  if (!monthName) return text
  return `${Number(day)} ${monthName} ${year}`
}

export const NOTIFICATION_TEMPLATE_LIMITS = Object.freeze({ title: 120, body: 320 })

export const NOTIFICATION_TEMPLATES = Object.freeze([
  {
    key: 'payment_activated',
    label: 'تفعيل رفيق Pro بعد تأكيد الدفع',
    where: 'صندوق المستخدم بعد مراجعة الدفع',
    title: 'رفيق Pro اتفعّل',
    body: 'اشتراكك شغال لحد {until}. طلبك رقم {requestId}.',
    params: { requestId: 'REQ-1042', until: notificationDate('2027-01-15') },
    paramHelp: { requestId: 'رقم الطلب', until: 'تاريخ انتهاء الاشتراك' },
    required: ['requestId', 'until']
  },
  {
    key: 'transit_reward',
    label: 'مكافأة اعتماد خط مواصلات',
    where: 'صندوق صاحب الخط بعد المراجعة',
    title: '+{points} نقطة',
    body: 'خط «{route}» اتعتمد، والنقاط دخلت حسابك.',
    params: { points: '15', route: 'المعادي - التحرير' },
    paramHelp: { points: 'عدد النقاط المضافة', route: 'اسم الخط اللي اتعتمد' },
    required: ['points', 'route']
  },
  {
    key: 'suggestion_reward',
    label: 'مكافأة اقتراح مقبول',
    where: 'صندوق صاحب الاقتراح بعد ما فريق رفيق يقبله',
    title: '+{points} نقطة',
    body: 'اقتراحك اتقبل، والنقاط دخلت حسابك. شكرًا إنك بتكبّر رفيق.',
    params: { points: '20' },
    paramHelp: { points: 'عدد النقاط المضافة' },
    required: ['points']
  },
  {
    key: 'community_mention',
    label: 'منشن في المجتمع',
    where: 'صندوق العضو اللي اتذكر',
    title: '{name} ذكرك في المجتمع',
    body: '«{text}»',
    params: { name: 'سارة', text: 'ممكن حد يقولي مواعيد مترو العتبة؟' },
    paramHelp: { name: 'اسم اللي كتب', text: 'نص المشاركة اللي اتذكرت فيها' },
    required: ['name', 'text']
  },
  {
    key: 'community_reply',
    label: 'رد على تعليق العضو',
    where: 'صندوق صاحب التعليق',
    title: '{name} رد عليك',
    body: '«{text}»',
    params: { name: 'سارة', text: 'أنا جربتها امبارح وكانت مزدحمة.' },
    paramHelp: { name: 'اسم اللي رد', text: 'نص الرد' },
    required: ['name', 'text']
  },
  {
    key: 'community_comment',
    label: 'تعليق على مشاركة العضو',
    where: 'صندوق صاحب المشاركة',
    title: '{name} علّق على مشاركتك',
    body: '«{text}»',
    params: { name: 'سارة', text: 'شكرًا على المعلومة، استفدت منها.' },
    paramHelp: { name: 'اسم اللي علّق', text: 'نص التعليق' },
    required: ['name', 'text']
  },
  {
    key: 'community_like_post',
    label: 'إعجاب بمشاركة',
    where: 'صندوق صاحب المشاركة',
    title: '{name} أعجب بمشاركتك',
    body: '«{text}»',
    params: { name: 'سارة', text: 'مواعيد مترو العتبة' },
    paramHelp: { name: 'اسم اللي عمل إعجاب', text: 'عنوان المشاركة' },
    required: ['name', 'text']
  },
  {
    key: 'community_like_comment',
    label: 'إعجاب بتعليق',
    where: 'صندوق صاحب التعليق',
    title: '{name} أعجب بتعليقك',
    body: '«{text}»',
    params: { name: 'سارة', text: 'أنا جربتها امبارح' },
    paramHelp: { name: 'اسم اللي عمل إعجاب', text: 'نص التعليق' },
    required: ['name', 'text']
  },
  // 20 Dec 2026: the four reminder categories and the eight reminder messages move into this document. The categories
  // were code strings and the messages lived in advicePolicy read into localStorage, so a reviewer changing a reminder
  // had to know which of three places it lived in. The code string stays the floor, the same rule as the eight above.
  { key: 'cat_smartAdhkar', label: 'فئة: أذكار الصباح والمساء والنوم والجمعة', where: 'شاشة الإشعارات، عنوان الفئة ووصفها', title: 'أذكار الصباح والمساء والنوم والجمعة', body: 'تذكير يومي بأذكار الصباح والمساء والنوم وسورة الكهف', params: {}, paramHelp: {}, required: [] },
  { key: 'cat_smartFasting', label: 'فئة: صيام الاثنين والخميس والأيام البيض', where: 'شاشة الإشعارات، عنوان الفئة ووصفها', title: 'صيام الاثنين والخميس والأيام البيض', body: 'تذكير ليلة الصيام بفضل صيام التطوع', params: {}, paramHelp: {}, required: [] },
  { key: 'cat_smartServices', label: 'فئة: تذكيرات المصالح والفواتير', where: 'شاشة الإشعارات، عنوان الفئة ووصفها', title: 'تذكيرات المصالح والفواتير والخدمات', body: 'قراءة العداد وتجديد الأوراق الرسمية', params: {}, paramHelp: {}, required: [] },
  { key: 'cat_smartGeneral', label: 'فئة: إشعارات عامة وتربوية ودينية', where: 'شاشة الإشعارات، عنوان الفئة ووصفها', title: 'إشعارات عامة وتربوية ودينية', body: 'رسائل تحفيزية وأدعية مختارة من رفيق', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_adhkar_morning', label: 'تذكير: أذكار الصباح', where: 'إشعار مجدول على الجهاز', title: '🌅 أذكار الصباح', body: 'ابدأ يومك بذكر الله.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_adhkar_evening', label: 'تذكير: أذكار المساء', where: 'إشعار مجدول على الجهاز', title: '🌇 أذكار المساء', body: 'حصنك في مسائك بذكر الله.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_adhkar_sleep', label: 'تذكير: أذكار قبل النوم', where: 'إشعار مجدول على الجهاز', title: '🌙 أذكار قبل النوم', body: 'اختم يومك بأذكار النوم وسورة الملك.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_fasting_mon', label: 'تذكير: صيام الاثنين', where: 'إشعار مجدول على الجهاز', title: '🌿 بكرة الاثنين', body: 'يوم تُعرض فيه الأعمال. ناوي تصوم؟', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_fasting_thu', label: 'تذكير: صيام الخميس', where: 'إشعار مجدول على الجهاز', title: '🌿 بكرة الخميس', body: 'سنة نبوية في الصيام. جهّز نيتك وسحورك.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_friday_kahf', label: 'تذكير: سورة الكهف يوم الجمعة', where: 'إشعار مجدول على الجهاز', title: '📖 جمعة مباركة', body: 'سورة الكهف نور ما بين الجمعتين.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_friday_salawat', label: 'تذكير: الصلاة على النبي يوم الجمعة', where: 'إشعار مجدول على الجهاز', title: 'ساعة استجابة يوم الجمعة', body: 'أكثروا من الصلاة على النبي ﷺ والدعاء.', params: {}, paramHelp: {}, required: [] },
  { key: 'smart_services_tip', label: 'تذكير: المصالح والفواتير', where: 'إشعار مجدول على الجهاز', title: 'ورقك وفواتيرك', body: 'راجع خطوات وأوراق المصالح الحكومية أو احسب فاتورة الكهرباء والمياه من رفيق.', params: {}, paramHelp: {}, required: [] }
])

export function notificationTemplate(key) {
  return NOTIFICATION_TEMPLATES.find(t => t.key === key) || null
}

// Fills only the tokens the caller has a value for. A token without a value stays visible in the text rather than
// turning into an empty space, so a half-filled message is obvious to whoever reads it instead of quietly wrong.
export function fillNotificationTemplate(text, params = {}) {
  return String(text == null ? '' : text).replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key]
    return value === undefined || value === null ? match : String(value)
  })
}

export function templateTokens(text) {
  return [...new Set(String(text == null ? '' : text).match(/\{\w+\}/g) || [])].map(t => t.slice(1, -1))
}

// A stored override is usable only when it is a real message: long enough to say something, inside the length the
// notification channel allows, and carrying every value the code would have carried.
export function validNotificationTemplate(key, value) {
  const tpl = notificationTemplate(key)
  if (!tpl) return { ok: false, error: 'قالب غير معروف.' }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, error: `${tpl.label}: النص مش مقروء.` }
  const title = typeof value.title === 'string' ? value.title.trim() : ''
  const body = typeof value.body === 'string' ? value.body.trim() : ''
  if (!title) return { ok: false, error: `${tpl.label}: العنوان فاضي.` }
  if (!body) return { ok: false, error: `${tpl.label}: النص فاضي.` }
  if (title.length > NOTIFICATION_TEMPLATE_LIMITS.title) return { ok: false, error: `${tpl.label}: العنوان أطول من ${NOTIFICATION_TEMPLATE_LIMITS.title} حرف.` }
  if (body.length > NOTIFICATION_TEMPLATE_LIMITS.body) return { ok: false, error: `${tpl.label}: النص أطول من ${NOTIFICATION_TEMPLATE_LIMITS.body} حرف.` }
  // A body that is nothing but placeholders reaches the reader as code. The one approved shape that is a value on
  // its own is a quoted one — «{text}» is Muse's final body for the community notices, and the reader sees a
  // quotation rather than a token. Anything else with no words left is still refused.
  const wordsLeft = body.replace(/\{[a-zA-Z0-9_]+\}/g, '').replace(/[\s«»:.,،؛\-]/g, '')
  if (!wordsLeft && !/^«\{\w+\}»$/.test(body)) return { ok: false, error: `${tpl.label}: النص كله متغيرات، لازم يكون فيه جملة مكتوبة.` }
  const known = new Set(Object.keys(tpl.params))
  const unknown = [...templateTokens(title), ...templateTokens(body)].filter(token => !known.has(token))
  if (unknown.length) return { ok: false, error: `${tpl.label}: ${unknown.map(t => `{${t}}`).join(' ')} مش متغير معروف.` }
  const missing = tpl.required.filter(token => !templateTokens(title).includes(token) && !templateTokens(body).includes(token))
  if (missing.length) return { ok: false, error: `${tpl.label}: لازم يفضل فيه ${missing.map(t => `{${t}}`).join(' ')}.` }
  return { ok: true, value: { title, body } }
}

// The whole document as stored: unknown keys dropped, unusable rows refused with the reason named.
export function normalizeNotificationTemplates(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw.templates && typeof raw.templates === 'object' && !Array.isArray(raw.templates) ? raw.templates : raw)
    : null
  if (!source) return { ok: true, templates: {} }
  const templates = {}
  for (const [key, value] of Object.entries(source)) {
    if (!notificationTemplate(key)) continue
    const checked = validNotificationTemplate(key, value)
    if (!checked.ok) return { ok: false, error: checked.error }
    templates[key] = checked.value
  }
  return { ok: true, templates }
}

// What actually goes out: the stored override when it is usable, the code string otherwise.
export function renderNotification(key, params = {}, overrides = null) {
  const tpl = notificationTemplate(key)
  if (!tpl) return null
  const stored = overrides && typeof overrides === 'object' ? overrides[key] : null
  const checked = stored ? validNotificationTemplate(key, stored) : { ok: false }
  const source = checked.ok ? checked.value : { title: tpl.title, body: tpl.body }
  return {
    key,
    title: fillNotificationTemplate(source.title, params),
    body: fillNotificationTemplate(source.body, params),
    source: checked.ok ? 'custom' : 'code'
  }
}

// What one card in the panel shows, so the preview on the screen can never disagree with the message that goes out.
// `drafts` holds the unsaved edits: a key that is absent means untouched, and `null` means «رجّع نص الكود».
export function notificationEditorState(key, stored = {}, drafts = {}) {
  const tpl = notificationTemplate(key)
  if (!tpl) return null
  const codeText = { title: tpl.title, body: tpl.body }
  const baseline = stored[key] || codeText
  const draft = Object.prototype.hasOwnProperty.call(drafts, key) ? drafts[key] : undefined
  const editing = draft !== undefined && draft !== null
  const reverted = draft === null && !!stored[key]
  // After «رجّع نص الكود» the card shows the code text it is going back to, while the stored row is still what goes out.
  const value = editing ? draft : (reverted ? codeText : baseline)
  const check = editing ? validNotificationTemplate(key, draft) : { ok: true, value: baseline }
  const problem = check.ok ? '' : check.error
  const differs = reverted || JSON.stringify(value || null) !== JSON.stringify(baseline || null)
  // A draft that cannot be saved is not what anyone receives: the stored row, or the code text, is still in force.
  const outgoingFrom = problem ? (stored[key] ? 'stored' : 'code') : (editing ? 'draft' : (stored[key] ? 'stored' : 'code'))
  const override = outgoingFrom === 'code' ? null : { [key]: outgoingFrom === 'draft' ? draft : stored[key] }
  return {
    value,
    problem,
    reverted,
    differs,
    outgoingFrom,
    isCustom: !!stored[key],
    preview: renderNotification(key, tpl.params, override)
  }
}

/** The stored rows, as {key: {title, body}}. Anything that is not a usable row is dropped, not trusted. */
export function copyOverridesFromDoc(value) {
  const rows = value && typeof value === 'object' ? value.templates : null
  const out = {}
  if (!rows || typeof rows !== 'object') return out
  for (const [key, row] of Object.entries(rows)) {
    if (!row || typeof row !== 'object') continue
    const title = typeof row.title === 'string' ? row.title.trim() : ''
    const body = typeof row.body === 'string' ? row.body.trim() : ''
    if (title || body) out[key] = { title, body }
  }
  return out
}

/** The copy for one key: the stored row where it has a value, the code string everywhere else. */
export function copyFor(key, fallbackTitle, fallbackBody, overrides = {}) {
  const row = overrides && overrides[key]
  return {
    title: (row && row.title) || fallbackTitle,
    body: (row && row.body) || fallbackBody
  }
}

// The panel's copy as the app read it this session, kept at module level so a screen deep in the tree can use it
// without threading a prop through every level. The App sets it once after the read; the render that follows a state
// change on App shows the new copy.
let runtimeCopy = {}

export function setRuntimeCopy(rows) { runtimeCopy = rows && typeof rows === 'object' ? rows : {} }

export function runtimeCopyFor(key, fallbackTitle, fallbackBody) {
  return copyFor(key, fallbackTitle, fallbackBody, runtimeCopy)
}
