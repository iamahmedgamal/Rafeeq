// Plain-language Free versus Pro copy. Numbers come from the entitlement policy so they never drift from the limits.
// Existing data is never removed when a limit is reached.
export function proComparisonRows(policy, lang = 'ar') {
  const en = lang === 'en'
  return [
    { id: 'documents', label: en ? 'Vault documents' : 'مستندات الخزنة', free: String(policy.freeDocuments), pro: String(policy.proDocuments) },
    { id: 'ai', label: en ? 'Daily questions to Rafeeq assistant' : 'أسئلة مساعد رفيق اليومية', free: en ? 'Daily limit' : 'حد يومي', pro: en ? 'Higher daily limit' : 'حد أعلى' },
    { id: 'edit', label: en ? 'Editing your community posts' : 'تعديل منشوراتك في المجتمع', free: en ? 'First 15 minutes' : 'أول 15 دقيقة', pro: en ? 'Any time' : 'في أي وقت' },
    { id: 'report', label: en ? 'Monthly expenses PDF report and CSV export' : 'تقرير مصروفات شهري PDF وتصدير CSV', free: '-', pro: en ? 'Included' : 'متاح' },
    { id: 'cards', label: en ? 'Extra card styles' : 'أشكال إضافية لبطاقات رفيق', free: en ? 'Classic' : 'الكلاسيك', pro: en ? 'Gold, emerald, night' : 'ذهبي وزمردي وليلي' },
    { id: 'look', label: en ? 'Themes, avatars, frames, PRO badge' : 'سمات وأفاتارات وإطارات وشارة PRO', free: en ? 'Basic' : 'الأساسي', pro: en ? 'All' : 'الكل' }
  ]
}
const LIMIT_TEXT = {
  document: p => ({ ar: `الباقة المجانية بتحفظ ${p.freeDocuments} مستند في الخزنة. مع رفيق Pro لحد ${p.proDocuments} مستند. مستنداتك الحالية بتفضل محفوظة.`, en: `Free keeps ${p.freeDocuments} vault document. Rafeeq Pro keeps up to ${p.proDocuments}. Your saved documents stay.` })
}
export function proLimitMessage(kind, policy, lang = 'ar', isPro = false) {
  const key = isPro && kind === 'child' ? 'member' : kind
  const text = (LIMIT_TEXT[key] || LIMIT_TEXT.child || LIMIT_TEXT.document)(policy)
  return lang === 'en' ? text.en : text.ar
}
export function proBenefits(policy = {}) {
  const docs = policy.proDocuments ?? 40
  return Object.freeze([
  `مستندات أكتر في الخزنة (لحد ${docs}) مع فلتر حسب نوع المستند.`,
  'حد يومي أعلى لأسئلة مساعد رفيق.',
  'سمات ألوان وأفاتارات وإطارات حصرية، اسم متوهج، وشارة «رفيق Pro».',
  'أشكال إضافية لبطاقات رفيق (ذهبي، زمردي، ليلي).',
  'تعديل منشوراتك في المجتمع في أي وقت (المجاني: أول 15 دقيقة بعد النشر).',
  'تصدير مصروفاتك كملف CSV وتقرير PDF شهري، ونسخة احتياطية مشفرة للخزنة والمصروفات.'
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
  const aiNote = en ? ' The daily assistant limit is set in the app settings.' : ' وحد أسئلة المساعد اليومي بيتحدد من إعدادات التطبيق.'
  return (en ? 'Your saved data stays saved after expiry.' : 'بياناتك بتفضل محفوظة بعد انتهاء الاشتراك.') + aiNote
}
