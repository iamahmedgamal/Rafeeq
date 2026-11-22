// Presentation classification only. Original country/type source items remain unchanged.
// Explicit identities avoid guessing a document type from fragments of Arabic text.
const GUIDANCE = { 'sa/tourist': [2, 3, 4], 'ae/tourist-multi-5y': [2], 'sa/work': [0], 'tr/evisa': [0, 2] }
const PASSPORT = new Set(['sa/tourist/0','sa/family/0','ae/tourist/1','ae/visit-relative-friend/1','ae/work/1','ae/transit/1','tr/evisa/1'])
const SOURCES = {
  passport: { text: 'لجواز السفر المصري: الإدارة العامة للجوازات وفروعها حسب الاختصاص المكاني داخل مصر، والقنصليات المصرية للمقيمين بالخارج. رابط الدليل يوضح الفروع، مش تحديد تلقائي للفرع المناسب ليك.', url: 'https://www.moi.gov.eg/passports/home/getpassport/', directoryUrl: 'https://moi.gov.eg/passports/home/index', readAt: '2026-11-23' },
  civil: { text: 'لو مستنداتك مصرية: قطاع الأحوال المدنية بيصدر شهادات الميلاد وصور قيود الزواج. الدليل الرسمي يوضح الخدمات؛ الترجمة والتصديق والفرع المناسب لطلبك لم تتأكد هنا.', url: 'https://psm.gov.eg/providers/1/services', readAt: '2026-11-23' },
}
export function visaPreparation(countryId, type) {
  const guidance = [], documents = []
  for (const [index, item] of (type?.documents || []).entries()) {
    const id = `${countryId}/${type.id}/${index}`
    if ((GUIDANCE[`${countryId}/${type.id}`] || []).includes(index)) { guidance.push({ ...item, id }); continue }
    const issuer = PASSPORT.has(id) ? SOURCES.passport : id === 'ae/visit-relative-friend/2' ? SOURCES.civil : null
    documents.push({ ...item, id, issuer })
  }
  return { documents, guidance }
}
