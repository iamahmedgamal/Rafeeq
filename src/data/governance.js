export const GOV_META_DEFAULT = {
  sourceLabel: 'بوابة مصر الرقمية والجهات الرسمية',
  sourceUrl: 'https://digital.gov.eg/',
  lastVerified: '2026-11-01',
  nextReview: '2027-02-01',
  status: 'published',
  feeType: 'estimate'
}

export const SERVICE_GOVERNANCE = {
  'id-card': {
    sourceLabel: 'قطاع الأحوال المدنية — وزارة الداخلية',
    sourceUrl: 'https://cso.moi.gov.eg/',
    lastVerified: '2026-11-10',
    nextReview: '2027-02-10',
    status: 'published',
    feeType: 'official'
  },
  'birth-cert': {
    sourceLabel: 'بوابة مصر الرقمية — الأحوال المدنية',
    sourceUrl: 'https://digital.gov.eg/',
    lastVerified: '2026-11-10',
    nextReview: '2027-02-10',
    status: 'published',
    feeType: 'official'
  },
  passport: {
    sourceLabel: 'الإدارة العامة للجوازات والهجرة',
    sourceUrl: 'https://moi.gov.eg/',
    lastVerified: '2026-11-10',
    nextReview: '2027-02-10',
    status: 'published',
    feeType: 'estimate'
  },
  'criminal-record': {"sourceLabel": "مصر الرقمية: شروط الأونلاين فقط؛ تفاصيل الفرع والرسوم غير مؤكدة", "sourceUrl": "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B5%D8%AD%D9%8A%D9%81%D8%A9-%D8%AD%D8%A7%D9%84%D8%A9-%D8%AC%D9%86%D8%A7%D8%A6%D9%8A%D8%A9-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9", "lastVerified": null, "nextReview": null, "status": "needs-review", "feeType": "unconfirmed"},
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
  }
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
