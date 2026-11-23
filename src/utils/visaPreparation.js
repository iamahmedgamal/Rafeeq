// Presentation classification only. Original country/type source items remain unchanged.
// Explicit identities avoid guessing a document type from fragments of Arabic text.
const GUIDANCE = { 'sa/tourist': [2, 3, 4], 'ae/tourist-multi-5y': [2], 'sa/work': [0], 'tr/evisa': [0, 2] }
const PASSPORT = new Set(['sa/tourist/0','sa/family/0','ae/tourist/1','ae/visit-relative-friend/1','ae/work/1','ae/transit/1','tr/evisa/1'])
const SPLIT = {
  'ae/tourist-multi-5y/0': [
    { text: 'صورة شخصية (حسب صفحة GDRFA دبي).' },
    { text: 'صورة جواز ساري 6 شهور على الأقل (حسب صفحة GDRFA دبي).', passport: true },
  ],
  'sa/umrah/0': [
    { text: 'جواز سفر ساري (حسب دليل العمرة).', passport: true },
    { text: 'وثيقة تأمين (حسب دليل العمرة).' },
    { text: 'شهادات التطعيم المطلوبة حسب الدليل الرسمي. الأنواع والتفاصيل مش موثقة هنا، راجع المصدر وجهة التقديم.' },
  ],
  'tr/work/0': [
    { text: 'جواز السفر ضمن مستندات التقديم الواردة في صفحة الوزارة.', passport: true },
    { text: 'استمارة طلب التأشيرة حسب صفحة الوزارة.' },
    { text: 'خطاب من صاحب العمل حسب صفحة الوزارة.' },
  ],
}
const SOURCES = {
  passport: { text: 'لجواز السفر المصري: الإدارة العامة للجوازات وفروعها حسب الاختصاص المكاني داخل مصر، والقنصليات المصرية للمقيمين بالخارج. رابط الدليل يوضح الفروع، مش تحديد تلقائي للفرع المناسب ليك.', url: 'https://www.moi.gov.eg/passports/home/getpassport/', directoryUrl: 'https://moi.gov.eg/passports/home/index', readAt: '2026-11-23' },
  civil: { text: 'لو مستنداتك مصرية: قطاع الأحوال المدنية بيصدر شهادات الميلاد وصور قيود الزواج. الدليل الرسمي يوضح الخدمات؛ الترجمة والتصديق والفرع المناسب لطلبك لم تتأكد هنا.', url: 'https://psm.gov.eg/providers/1/services', readAt: '2026-11-23' },
}
export function visaPreparation(countryId, type) {
  const guidance = [], documents = []
  for (const [index, item] of (type?.documents || []).entries()) {
    const id = `${countryId}/${type.id}/${index}`
    if ((GUIDANCE[`${countryId}/${type.id}`] || []).includes(index)) { guidance.push({ ...item, id }); continue }
    const parts = SPLIT[id] || [{ text: item.text, passport: PASSPORT.has(id) }]
    for (const [part, row] of parts.entries()) {
      const issuer = row.passport ? SOURCES.passport : id === 'ae/visit-relative-friend/2' ? SOURCES.civil : null
      documents.push({ ...item, text: row.text, id: `${id}/${part}`, sourceItemId: id, issuer })
    }
    if (id === 'tr/work/0') guidance.push({ ...item, id: `${id}/employer`, text: 'باقي المستندات بيقدمها صاحب العمل لوزارة العمل والضمان الاجتماعي خلال 10 أيام عمل من التقديم، حسب صفحة الوزارة.' })
  }
  return { documents, guidance }
}

// Based on the original source/part identity, never editable text or display order.
export function visaRowId(row) {
  // Pin to original content too. A later built-in revision must not silently reuse an old override.
  let hash = 2166136261
  for (const char of JSON.stringify([row.text, row.src || []])) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  return row.id.replaceAll('/', '_') + '_v' + hash.toString(16)
}
