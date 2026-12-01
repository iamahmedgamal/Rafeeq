import { HEALTH_FEATURES } from './features.js'
// Plain-language Free versus Pro copy. Numbers come from the entitlement policy so they never drift from the limits.
// Existing data is never removed when a limit is reached.
export function proComparisonRows(policy, lang = 'ar') {
  const en = lang === 'en'
  return [
    ...(HEALTH_FEATURES ? [{ id: 'members', label: en ? 'Family profiles' : 'ملفات الأسرة', free: en ? `${policy.freeChildren} child` : `${policy.freeChildren} طفل`, pro: en ? `up to ${policy.proMembers} people` : `لحد ${policy.proMembers} فرد` }] : []),
    { id: 'documents', label: en ? 'Vault documents' : 'مستندات الخزنة', free: String(policy.freeDocuments), pro: en ? `up to ${policy.proDocuments}` : `لحد ${policy.proDocuments}` },
    ...(HEALTH_FEATURES ? [
      { id: 'meds', label: en ? 'Active medication reminders' : 'تذكيرات الدواء النشطة', free: String(policy.freeMedication), pro: en ? `up to ${policy.proMedication}` : `لحد ${policy.proMedication}` },
      { id: 'share', label: en ? 'Family sharing with a partner' : 'مشاركة الأسرة مع شريكك', free: '-', pro: en ? 'Included' : 'متاحة' }
    ] : []),
    { id: 'ai', label: en ? 'Daily questions to Rafeeq assistant' : 'أسئلة مساعد رفيق اليومية', free: en ? 'Daily limit' : 'حد يومي', pro: en ? 'Higher daily limit' : 'حد يومي أعلى' },
    { id: 'edit', label: en ? 'Editing your community posts' : 'تعديل منشوراتك في المجتمع', free: en ? 'First 15 minutes' : 'أول 15 دقيقة', pro: en ? 'Any time' : 'في أي وقت' },
    { id: 'report', label: en ? 'Monthly expenses PDF report and CSV export' : 'تقرير مصروفات شهري PDF وتصدير CSV', free: '-', pro: en ? 'Included' : 'متاح' },
    { id: 'cards', label: en ? 'Extra card styles' : 'أشكال إضافية لبطاقات رفيق', free: en ? 'Classic' : 'الكلاسيك', pro: en ? 'Gold, emerald, night' : 'ذهبي وزمردي وليلي' },
    { id: 'look', label: en ? 'Themes, avatars, frames, PRO badge' : 'سمات وأفاتارات وإطارات وشارة PRO', free: en ? 'Basic' : 'الأساسي', pro: en ? 'All' : 'الكل' }
  ]
}
const HEALTH_LIMIT_TEXT = {
  child: p => ({ ar: `وصلت لحد ملفات الأسرة المجانية (${p.freeChildren} طفل). مع رفيق برو تضيف لحد ${p.proMembers} فرد. بياناتك الحالية بتفضل محفوظة.`, en: `You reached the free family limit (${p.freeChildren} child). Rafeeq Pro adds up to ${p.proMembers} people. Your saved data stays.` }),
  member: p => ({ ar: `وصلت لحد ملفات الأسرة في باقتك (${p.proMembers} فرد).`, en: `You reached the family limit of your plan (${p.proMembers} people).` }),
  medication: p => ({ ar: `وصلت لحد تذكيرات الدواء النشطة (${p.freeMedication} في المجاني). مع رفيق برو لحد ${p.proMedication}. تقدر كمان توقف جدول انتهى.`, en: `You reached the active medication limit (${p.freeMedication} on Free). Rafeeq Pro allows up to ${p.proMedication}. You can also stop a finished schedule.` }),
}
const LIMIT_TEXT = { ...(HEALTH_FEATURES ? HEALTH_LIMIT_TEXT : {}),
  document: p => ({ ar: (HEALTH_FEATURES?`الباقة المجانية بتحفظ ${p.freeDocuments} مستند في الخزنة. مع رفيق برو لحد ${p.proDocuments} مستند. مستنداتك الحالية بتفضل محفوظة.`:`الباقة المجانية بتحفظ ${p.freeDocuments} مستند في الخزنة. مع الاشتراك لحد ${p.proDocuments} مستند. مستنداتك الحالية بتفضل محفوظة.`), en: (HEALTH_FEATURES?`Free keeps ${p.freeDocuments} vault document. Rafeeq Pro keeps up to ${p.proDocuments}. Your saved documents stay.`:`Free keeps ${p.freeDocuments} vault document. A subscription keeps up to ${p.proDocuments}. Your saved documents stay.`) })
}
export function proLimitMessage(kind, policy, lang = 'ar', isPro = false) {
  const key = isPro && kind === 'child' ? 'member' : kind
  const text = (LIMIT_TEXT[key] || LIMIT_TEXT.child || LIMIT_TEXT.document)(policy)
  return lang === 'en' ? text.en : text.ar
}
export function proBenefits(policy = {}) {
  const docs = policy.proDocuments ?? 40
  return Object.freeze([
  ...(HEALTH_FEATURES ? ['مشاركة الأسرة مع شريكك، وأفراد أكتر في الملفات.'] : []),
  (HEALTH_FEATURES?`مستندات أكتر في الخزنة (لحد ${docs}) وجداول أدوية أكتر، مع فلتر حسب نوع المستند.`:`مستندات أكتر في الخزنة (لحد ${docs}) مع فلتر حسب نوع المستند.`),
  'حد يومي أعلى لأسئلة مساعد رفيق.',
  'سمات ألوان وأفاتارات وإطارات حصرية، اسم متوهج، وشارة «رفيق برو».',
  'أشكال إضافية لبطاقات رفيق (ذهبي، زمردي، ليلي).',
  'تعديل منشوراتك في المجتمع في أي وقت (المجاني: أول 15 دقيقة بعد النشر).',
  (HEALTH_FEATURES?'تصدير مصروفاتك كملف CSV وتقرير PDF شهري، وتقرير PDF للتطعيمات والنمو، ونسخة احتياطية مشفرة للأسرة والمصروفات.':'تصدير مصروفاتك كملف CSV وتقرير PDF شهري، ونسخة احتياطية مشفرة للمصروفات.')
])
}
export const PRO_BENEFITS_AR = proBenefits()
// Payment requests, plan picker, pay button, proof form and promo code are for Free users, expired users
// and people in renewal grace. An active Pro user sees no payment UI until Pro actually ends.
export function shouldShowPayment({ isPro = false, inRenewalGrace = false } = {}) {
  return !isPro || Boolean(inRenewalGrace)
}

// Data-stays-saved line under the comparison. The 7-day transition for extra medication schedules exists only where medication features exist.
export function proDataNote(policy = {}, lang = 'ar') {
  const en = lang === 'en'
  if (!HEALTH_FEATURES) return en ? 'Your saved data stays saved after expiry.' : 'بياناتك بتفضل محفوظة بعد انتهاء الاشتراك.'
  return en
    ? `Data stays saved after expiry. Extra medication schedules have a ${policy.medicationGraceDays}-day transition.`
    : `بياناتك بتفضل محفوظة بعد انتهاء الاشتراك. جداول الأدوية الإضافية ليها فترة انتقالية ${policy.medicationGraceDays} أيام.`
}
