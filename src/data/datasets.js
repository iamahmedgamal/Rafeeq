export const DATASET_REGISTRY = [
  {
    id: 'gov_offices_cairo_giza',
    category: 'مكاتب حكومية',
    source: 'تحقق يدوي عبر خرائط Google Maps والبيانات الرسمية للمصالح',
    license: 'بيانات استرشادية مجمعة يدوياً لتطبيق رفيق',
    coverage: 'القاهرة والجيزة (31+ مكتب سجل مدني وتأمينات)',
    lastUpdated: '2026-11-14',
    qualityStatus: 'verified_partial'
  },
  {
    id: 'schools_egypt_special',
    category: 'مدارس',
    source: 'وزارة التربية والتعليم المصرية (emis.gov.eg / nes.moe.gov.eg / ejs4students.moe.gov.eg / moe.gov.eg/stem)',
    license: 'بيانات حكومية عامة',
    coverage: 'مدارس النيل واليابانية وSTEM الموثقة',
    lastUpdated: '2026-11-14',
    qualityStatus: 'verified_partial'
  },
  {
    id: 'metro_lrt_monorail',
    category: 'محطات مترو وقطارات',
    source: 'الهيئة القومية للأنفاق والشركة المصرية لإدارة وتشغيل المترو',
    license: 'بيانات نقل عام استرشادية',
    coverage: 'خطوط المترو 1 و2 و3 + محاور LRT والمونوريل والقطارات الرئيسية',
    lastUpdated: '2026-11-14',
    qualityStatus: 'verified_partial'
  },
  {
    id: 'universities_hospitals_bus',
    category: 'جامعات ومستشفيات ومواقف',
    source: 'بانتظار استيراد بيانات مفتوحة موثقة الترخيص (OpenStreetMap / البيانات الحكومية المفتوحة)',
    license: 'قيد المراجعة — لا تُدرج إحداثيات غير موثقة',
    coverage: 'قيد التوسيع التدريجي',
    lastUpdated: '2026-11-15',
    qualityStatus: 'pending_open_dataset'
  }
]

export function validateImportedLocation(row) {
  if (!row || !row.name || !row.category || !row.source || !row.license) {
    return { ok: false, reason: 'Missing required provenance fields (name, category, source, license)' }
  }
  if (row.lat !== undefined || row.lng !== undefined) {
    const lat = Number(row.lat), lng = Number(row.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 21 || lat > 32 || lng < 24 || lng > 37) {
      return { ok: false, reason: 'Coordinates outside valid Egypt bounding box' }
    }
  }
  return { ok: true }
}

export function importValidatedLocations(rows = []) {
  const accepted = []
  const rejected = []
  for (const row of rows) {
    const check = validateImportedLocation(row)
    if (check.ok) accepted.push({ ...row, importedAt: new Date().toISOString() })
    else rejected.push({ row, reason: check.reason })
  }
  return { accepted, rejected }
}

// Where this file's rows come from, in the three states scripts/audit-provenance.mjs reads (main, 29 Dec 2026):
// external needs a link or a document, internal is something we defined, community came from people. This one:
export const DATA_PROVENANCE = Object.freeze({ provenance: 'internal', reason: 'سجل بياناتنا: أي ملف بيغذّي أي شاشة.' })
