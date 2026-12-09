import { ABROAD_META, CONSULAR_SERVICES_GUIDE, EMBASSIES } from '../data/abroad.js'
import { EMBASSY_CHECKS, EMBASSY_CHECKED_AT } from '../data/embassyChecks.js'

// The Egyptians-abroad sources, as rows the sources page prints. Each row says what it covers, the page, and the day
// it was read; a row with no day says so, and a guide with no source says so. Nothing is filled in.
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))
const https = v => (/^https:\/\//.test(String(v || '')) ? String(v) : '')
export const EMBASSY_STATUS_AR = { matched: 'اتطابق مع المصدر', partial: 'اتطابق جزئيًا', conflict: 'مش محسوم', unconfirmed: 'لم يتأكد من مصدر رسمي' }

export function abroadSourceRows() {
  const rows = []
  rows.push({ id: 'meta', covers: 'السفر بالخارج: عام', text: String(ABROAD_META.source || ''), url: '', read: iso(ABROAD_META.verifiedAt) ? String(ABROAD_META.verifiedAt) : '' })
  rows.push({ id: 'prayer', covers: 'مواقيت الصلاة بالخارج', text: 'AlAdhan API', url: https(ABROAD_META.prayerApi), read: '' })
  const guide = Array.isArray(CONSULAR_SERVICES_GUIDE) ? CONSULAR_SERVICES_GUIDE : []
  for (const g of guide) {
    const sources = Array.isArray(g.sources) ? g.sources.filter(x => https(x.url)) : []
    if (!sources.length) {
      // A summary nobody can point at a page for says so plainly, once, and names what it covers.
      rows.push({ id: 'guide-' + g.id, covers: 'الدليل القنصلي: ' + String(g.title || ''), text: 'مفيش مصدر مسجل', url: '', read: '', none: true })
      continue
    }
    for (const [i, src] of sources.entries()) {
      rows.push({ id: 'guide-' + g.id + '-' + i, covers: 'الدليل القنصلي: ' + String(g.title || ''), text: String(src.title || ''), url: https(src.url), read: iso(src.checkedAt) ? String(src.checkedAt) : '' })
    }
  }
  for (const e of EMBASSIES || []) {
    const ck = EMBASSY_CHECKS[e.cityEn]
    rows.push({
      id: 'embassy-' + e.cityEn,
      covers: String(e.country || e.name || e.cityEn),
      text: '',
      url: https(e.url),
      check: ck ? { url: https(ck.source), supported: String(ck.supported || ''), status: EMBASSY_STATUS_AR[ck.status] || '' } : null,
      read: iso(EMBASSY_CHECKED_AT) ? String(EMBASSY_CHECKED_AT) : ''
    })
  }
  return rows
}
