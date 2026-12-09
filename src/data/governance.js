// The record a service gets when nobody has entered one. It carries no source label, no source, no date and no
// review promise, because a service that has not been looked at has none of those, and a fallthrough row that
// inherited them would print evidence nobody earned: the card would name the Digital Egypt portal as the source of
// a page no one opened, and the source block would print 1 نوفمبر 2026 as the day it was reviewed. Every field the
// screens read off governance is deliberately empty here, so an unentered service shows nothing rather than a
// plausible claim. status says what is true of it: it needs a review.
export const GOV_META_DEFAULT = {
  sourceLabel: '',
  sourceUrl: '',
  lastVerified: null,
  nextReview: null,
  status: 'needs-review',
  feeType: 'estimate',
}

export const SERVICE_GOVERNANCE = {
  "notary-appointment-booking": {"sourceLabel":"مصر الرقمية: حجز ميعاد توثيق","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AD%D8%AC%D8%B2-%D9%85%D9%8A%D8%B9%D8%A7%D8%AF-%D8%AA%D9%88%D8%AB%D9%8A%D9%82","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  "marriage-doc-copy": {"sourceLabel":"مصر الرقمية: مستخرج صورة رسمية من وثيقة زواج","sourceUrl":"https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88%D8%B1%D8%A9-%D8%B1%D8%B3%D9%85%D9%8A%D8%A9-%D9%85%D9%86-%D9%88%D8%AB%D9%8A%D9%82%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  "divorce-doc-copy": {"sourceLabel":"مصر الرقمية: مستخرج صورة رسمية من وثيقة طلاق","sourceUrl":"https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88%D8%B1%D8%A9-%D8%B1%D8%B3%D9%85%D9%8A%D8%A9-%D9%85%D9%86-%D9%88%D8%AB%D9%8A%D9%82%D8%A9-%D8%B7%D9%84%D8%A7%D9%82","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  "travel-declaration-family": {"sourceLabel":"مصر الرقمية: تحرير إقرار رسمي بسفر الزوجة / الإبن","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%A7%D9%82%D8%B1%D8%A7%D8%B1-%D8%B1%D8%B3%D9%85%D9%8A-%D8%A8%D8%B3%D9%81%D8%B1-%D8%A7%D9%84%D8%B2%D9%88%D8%AC%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  "civil-case-filing-lawyer": {"sourceLabel":"مصر الرقمية: إقامة دعوى مدنية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A5%D9%82%D8%A7%D9%85%D8%A9-%D8%AF%D8%B9%D9%88%D9%89-%D9%85%D8%AF%D9%86%D9%8A%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  "case-inquiries-lawyer": {"sourceLabel":"مصر الرقمية: استعلام عن رول دعوى","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%B1%D9%88%D9%84-%D8%AF%D8%B9%D9%88%D9%89","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'id-card': {
    sourceLabel: 'قطاع الأحوال المدنية — وزارة الداخلية',
    sourceUrl: 'https://cso.moi.gov.eg/',
    lastVerified: '2026-11-26',
    nextReview: '2027-02-26',
    status: 'published',
    feeType: 'unconfirmed'
  },
  'birth-cert': {
    sourceLabel: 'بوابة مصر الرقمية — الأحوال المدنية',
    sourceUrl: 'https://digital.gov.eg/',
    lastVerified: '2026-11-26',
    nextReview: '2027-02-26',
    status: 'published',
    feeType: 'unconfirmed'
  },
  passport: {
    sourceLabel: 'الإدارة العامة للجوازات والهجرة',
    sourceUrl: 'https://www.moi.gov.eg/passports',
    lastVerified: '2026-11-26',
    nextReview: '2027-02-26',
    status: 'published',
    feeType: 'unconfirmed'
  },
  'criminal-record': {"sourceLabel": "مصر الرقمية: شروط الأونلاين فقط؛ تفاصيل الفرع والرسوم غير مؤكدة", "sourceUrl": "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B5%D8%AD%D9%8A%D9%81%D8%A9-%D8%AD%D8%A7%D9%84%D8%A9-%D8%AC%D9%86%D8%A7%D8%A6%D9%8A%D8%A9-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9", "lastVerified": null, "nextReview": null, "status": "needs-review", "feeType": "undated"},
  'driving-license': {
    sourceLabel: 'بوابة مرور مصر — وزارة الداخلية',
    sourceUrl: 'https://traffic.moi.gov.eg/',
    lastVerified: '2026-11-05',
    nextReview: '2027-02-05',
    status: 'published',
    feeType: 'estimate'
  },
  schools: {
    sourceLabel: 'وزارة التربية والتعليم والتعليم الفني',
    sourceUrl: 'https://emis.gov.eg/',
    lastVerified: '2026-11-14',
    nextReview: '2027-02-14',
    status: 'published',
    feeType: 'official'
  },
  abroad: {
    sourceLabel: 'وزارة الخارجية المصرية — الشؤون القنصلية',
    sourceUrl: 'https://www.mfa.gov.eg/',
    lastVerified: '2026-11-14',
    nextReview: '2027-02-14',
    status: 'published',
    feeType: 'estimate'
  },
  'legal-aid-notary': {"sourceLabel":"مصلحة الشهر العقاري والتوثيق — عبر بوابة مصر الرقمية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83%D9%8A%D9%84-%D8%B9%D8%A7%D9%85-%D9%81%D9%8A-%D8%A7%D9%84%D9%82%D8%B6%D8%A7%D8%A7%D9%8A%D8%A7-%D8%B9%D9%86-%D9%86%D9%81%D8%B3%D9%87","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'notary': {"sourceLabel":"مصلحة الشهر العقاري والتوثيق — عبر بوابة مصر الرقمية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83%D9%8A%D9%84-%D8%B9%D8%A7%D9%85-%D8%B1%D8%B3%D9%85%D9%8A-%D8%B9%D9%86-%D9%86%D9%81%D8%B3%D9%87","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'car-poa': {"sourceLabel":"مصلحة الشهر العقاري والتوثيق — عبر بوابة مصر الرقمية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83%D9%8A%D9%84-%D8%A8%D9%8A%D8%B9-%D9%85%D8%B1%D9%83%D8%A8%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'work-stub': {"sourceLabel":"وزارة العمل — خدمة شهادة القيد عبر بوابة مصر الرقمية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%AF","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'work-permit': {"sourceLabel":"وزارة الداخلية — تصاريح العمل؛ وزارة الخارجية للمسار القنصلي","sourceUrl":"https://www.moi.gov.eg/home/directoryservices","lastVerified":"2026-11-25","nextReview":"2027-02-25","status":"published","feeType":"unconfirmed"},
  'military-cert': {"sourceLabel":"إدارة السجلات العسكرية — القوات المسلحة","sourceUrl":"https://seglat.mod.gov.eg/Application.aspx","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'travel-permit': {"sourceLabel":"إدارة التجنيد والتعبئة — القوات المسلحة","sourceUrl":"https://tagned.mod.gov.eg/18militaryServiceTravelPermissionC.aspx","lastVerified":"2026-11-25","nextReview":"2027-02-25","status":"published","feeType":"unconfirmed"},
  'mfa-attestation': {"sourceLabel":"وزارة الخارجية المصرية: مكاتب التصديقات","sourceUrl":"https://www.mfa.gov.eg/ar/RatificationOffices/Details","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'skill-measure-cert': {"sourceLabel":"مصر الرقمية: استخراج شهادة قياس مستوى مهارة","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%A7%D8%B3-%D9%85%D8%B3%D8%AA%D9%88%D9%89-%D9%85%D9%87%D8%A7%D8%B1%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'practice-license': {"sourceLabel":"مصر الرقمية: استخراج ترخيص مزاولة مهنة","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D9%85%D8%B2%D8%A7%D9%88%D9%84%D8%A9-%D9%85%D9%87%D9%86%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'work-stub-profession-change': {"sourceLabel":"مصر الرقمية: تغيير المهنة في شهادة القيد","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%AA%D8%BA%D9%8A%D9%8A%D8%B1-%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%A9-%D9%81%D9%8A-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D9%82%D9%8A%D8%AF","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'work-stub-verify': {"sourceLabel":"مصر الرقمية: التحقق من صحة شهادة قيد","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%AA%D8%AD%D9%82%D9%82-%D9%85%D9%86-%D8%B5%D8%AD%D8%A9-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%AF","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'case-data-inquiry': {"sourceLabel":"مصر الرقمية: الاستعلام عن بيانات دعوى","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D8%AF%D8%B9%D9%88%D9%8A","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"},
  'property-dispositions-cert': {"sourceLabel":"مصر الرقمية: استخراج شهادة تصرفات عقارية","sourceUrl":"https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA-%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9","lastVerified":"2026-11-26","nextReview":"2027-02-26","status":"published","feeType":"unconfirmed"}
}

export function getServiceGovernance(id) {
  return SERVICE_GOVERNANCE[id] || GOV_META_DEFAULT
}

export function daysSince(dateStr) {
  if (!dateStr) return 999
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.max(0, Math.floor(diff / 86400000))
}

export function isStaleRecord(dateStr, maxDays = 90) {
  return daysSince(dateStr) > maxDays
}
