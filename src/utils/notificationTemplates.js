// The copy a person actually receives, kept in one place so the panel can change it without a build.
//
// Every template keeps a code string in the repo. The panel may store a replacement in
// settings/notificationTemplates; when it has not, or when what it stored is not usable, the code string is what goes
// out. A message that reaches a person never depends on the panel having been right.

export const NOTIFICATION_TEMPLATE_LIMITS = Object.freeze({ title: 120, body: 320 })

export const NOTIFICATION_TEMPLATES = Object.freeze([
  {
    key: 'payment_activated',
    label: 'تفعيل رفيق Pro بعد تأكيد الدفع',
    where: 'صندوق المستخدم بعد مراجعة الدفع',
    title: 'تم تفعيل رفيق Pro',
    body: 'تم تأكيد طلب الدفع ({requestId}) وتفعيل رفيق Pro لحد {until}.',
    params: { requestId: 'REQ-1042', until: '2027-01-15' },
    required: ['requestId', 'until']
  },
  {
    key: 'transit_reward',
    label: 'مكافأة اعتماد خط مواصلات',
    where: 'صندوق صاحب الخط بعد المراجعة',
    title: 'مكافأة مساهمة (+{points} نقطة)',
    body: 'تم اعتماد خط المواصلات «{route}» وإضافة النقاط لحسابك.',
    params: { points: '15', route: 'المعادي - التحرير' },
    required: ['points', 'route']
  },
  {
    key: 'suggestion_reward',
    label: 'مكافأة اقتراح مقبول',
    where: 'صندوق صاحب الاقتراح بعد ما فريق رفيق يقبله',
    title: 'مكافأة اقتراح (+{points} نقطة)',
    body: 'قبلنا اقتراحك «{type}» وأضفنا النقاط لحسابك. شكراً على مساعدتك.',
    params: { points: '20', type: 'منتج ناقص' },
    required: ['points', 'type']
  },
  {
    key: 'community_mention',
    label: 'منشن في المجتمع',
    where: 'صندوق العضو اللي اتذكر',
    title: 'منشن جديد في المجتمع من {name}',
    body: 'ذكرك {name} في المجتمع: «{text}». افتح المشاركة ورد عليه.',
    params: { name: 'سارة', text: 'ممكن حد يقولي مواعيد مترو العتبة؟' },
    required: ['name', 'text']
  },
  {
    key: 'community_reply',
    label: 'رد على تعليق العضو',
    where: 'صندوق صاحب التعليق',
    title: 'رد جديد من {name}',
    body: 'رد عليك {name} على تعليقك: «{text}».',
    params: { name: 'سارة', text: 'أنا جربتها امبارح وكانت مزدحمة.' },
    required: ['name', 'text']
  },
  {
    key: 'community_comment',
    label: 'تعليق على مشاركة العضو',
    where: 'صندوق صاحب المشاركة',
    title: 'تعليق جديد على مشاركتك من {name}',
    body: 'علّق {name} على مشاركتك: «{text}».',
    params: { name: 'سارة', text: 'شكرًا على المعلومة، استفدت منها.' },
    required: ['name', 'text']
  },
  {
    key: 'community_like_post',
    label: 'إعجاب بمشاركة',
    where: 'صندوق صاحب المشاركة',
    title: 'إعجاب جديد من {name}',
    body: 'أعجب {name} بمشاركتك: «{text}».',
    params: { name: 'سارة', text: 'مواعيد مترو العتبة' },
    required: ['name', 'text']
  },
  {
    key: 'community_like_comment',
    label: 'إعجاب بتعليق',
    where: 'صندوق صاحب التعليق',
    title: 'إعجاب جديد من {name}',
    body: 'أعجب {name} بتعليقك: «{text}».',
    params: { name: 'سارة', text: 'أنا جربتها امبارح' },
    required: ['name', 'text']
  }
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
  // A body that is nothing but placeholders reaches the reader as code: «{text}» was the whole message for three of
  // these templates. A sentence has to survive when every placeholder is filled with nothing.
  if (!body.replace(/\{[a-zA-Z0-9_]+\}/g, '').replace(/[\s«»:.,،؛\-]/g, '')) return { ok: false, error: `${tpl.label}: النص كله متغيرات، لازم تفضل فيه جملة.` }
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
