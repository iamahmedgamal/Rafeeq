// Official minimum: Cairo governorate (2025), FRA statement (6 Jan 2025,
// citing the Nov 2022 Civil Status Law amendment). This is not a passport rule.
export const FIRST_ID_LABEL = 'بطاقة لأول مرة — 15 سنة فأكثر'
export const ID_ELIGIBILITY_NOTICE = 'أول بطاقة رقم قومي من سن 15 سنة فأكثر.'
export const ID_AGE_CAIRO_SOURCE = 'https://www.cairo.gov.eg/ar/news/2025/3ddd7f9e597042a9808999bbbbabb62f'
export const ID_AGE_FRA_SOURCE = 'https://fra.gov.eg/en/fra_news/%D8%A7%D9%84%D8%B1%D9%82%D8%A7%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%A7%D9%84%D9%8A%D8%A9-%D8%AA%D8%B3%D9%85%D8%AD-%D9%84%D9%84%D8%B4%D8%A8%D8%A7%D8%A8-%D8%AD%D8%A7%D9%85%D9%84%D9%8A-%D8%A8%D8%B7%D8%A7/'

export function isRetiredNationalIdCase(serviceId, variant) {
  if (serviceId !== 'id-card') return false
  const id = String(variant?.id || '')
  const name = String(variant?.name || '').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) % 16)).replace(/[\u064B-\u0652]/g,'')
  return id === 'first-under-15' || /(?:أقل|اقل|دون|under)\s*(?:من\s*)?15\b/i.test(name)
}

// Applies after dashboard/research/bundled merges: a stale override is not a way
// to restore a legally unavailable ID case. Other service variants are untouched.
export function enforceNationalIdEligibility(variants) {
  if (!Array.isArray(variants?.['id-card'])) return variants
  return { ...variants, 'id-card': variants['id-card']
    .filter(row => !isRetiredNationalIdCase('id-card', row))
    .map(row => row.id === 'first' ? { ...row, name: FIRST_ID_LABEL } : row) }
}
