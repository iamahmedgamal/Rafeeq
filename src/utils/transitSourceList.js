import { TRANSIT_SOURCES, METRO_FARE_SOURCE, INTERCITY_BUSES } from '../data/transit.js'
import { CAIRO_BUS_TARIFF_LINES } from '../data/cairoBusTariffLines.js'

// Every transport source the app holds, as rows the sources page prints. A row says what it covers, who it came from,
// and the day it was read. The day is kept in the form the record gave it: an ISO day stays a day, and a stamp written
// in words («نوفمبر 2026») stays words. A row with no day says so. Nothing here is filled in.
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))
const https = v => (/^https:\/\//.test(String(v || '')) ? String(v) : '')

// The tab lines the transit screen prints today (Transit.jsx SOURCE_LINE_BY_TAB). They are text only: no page, no day.
// A test keeps them equal to the screen until the screen's own line is retired.
export const TRANSIT_TAB_LINES = [
  { id: 'brt', covers: 'الأتوبيس الترددي', text: 'بوابة محافظة القاهرة (cairo.gov.eg) لأسعار التذاكر ومواعيد التشغيل' },
  { id: 'lrt', covers: 'القطار الكهربائي الخفيف', text: 'الهيئة القومية للأنفاق' },
  { id: 'intercity', covers: 'أتوبيسات بين المدن', text: 'مواقع شركات الأتوبيس نفسها (سوبر جيت، جو باص وغيرهم)' },
  { id: 'buses', covers: 'خطوط الأتوبيس', text: 'المصادر الرسمية للخطوط' },
  { id: 'community', covers: 'سجلات المجتمع', text: 'المصادر المكتوبة على كل سجل' }
]

// `prices` is transportPrices.index.json, passed in so this file stays plain JS for node and the bundler alike.
export function transitSourceRows(prices, tripPrices = {}) {
  const rows = []
  // 10 Dec 2026 (Ahmed, item 13): a trip price row no longer prints the search it came from, so that search is listed
  // here instead - the route, the travel day the price was for, the page it was read from and the day it was read.
  const routeOf = new Map((INTERCITY_BUSES || []).map(b => [b.id, b.route]))
  for (const [id, tp] of Object.entries(tripPrices || {})) {
    if (!https(tp?.source)) continue
    const read = String(tp.readAt || '').slice(0, 10)
    rows.push({ id: 'trip-price-' + id, covers: 'أسعار رحلات بين المدن: ' + (routeOf.get(id) || id), text: 'صفحة الشركة', url: https(tp.source), read: iso(read) ? read : '' })
  }
  const fare = METRO_FARE_SOURCE || {}
  if (https(fare.url)) {
    rows.push({ id: 'metro-fares', covers: 'المترو: أسعار التذاكر', text: 'بوابة محافظة القاهرة', url: https(fare.url), read: iso(fare.checkedAt) ? String(fare.checkedAt) : '', stamp: String(fare.sourceStamp || '') })
  }
  const metro = (TRANSIT_SOURCES || {}).metro
  if (metro && metro.source) rows.push({ id: 'metro-stations', covers: 'المترو: عدد المحطات', text: String(metro.source), url: '', read: '', stamp: String(metro.verifiedAt || '') })
  const rail = (TRANSIT_SOURCES || {}).rail
  if (rail && rail.source) rows.push({ id: 'rail', covers: 'القطارات: المواعيد والأسعار', text: String(rail.source), url: '', read: '', stamp: String(rail.verifiedAt || ''),
    // The limits the trains tab used to spell out under «عن المصدر»: they say what the number is and is not, not
    // where it came from, so they move here with the source instead of leaving the app with the block.
    note: 'الأسعار والمواعيد في قائمة القطارات نتائج بحث مسجلة، مش جدول دائم ولا سعر حالي ولا تأكيد مقاعد. عدد المقاعد بيتقرأ من نفس الموقع لحظة ما تطلبه، ووقت القراءة مكتوب جنبه. اختلاف النتائج بين يومين أو غياب رقم مش دليل إن خدمة اتلغت. كل الأسعار بالجنيه، لاتجاه واحد وبدون الخدمات الإضافية.' })
  for (const t of TRANSIT_TAB_LINES) rows.push({ id: t.id, covers: t.covers, text: t.text, url: '', read: '', stamp: '' })
  // The bus price sets are one source read on several days. One row, the latest reading first and the earlier ones
  // after it. These are READING days (fetchedFrom, fetchedTo, fetchedAt), never the travel days the prices are for.
  const sets = (prices && prices.buses && prices.buses.sets) || {}
  const days = new Set()
  for (const key of Object.keys(sets)) {
    const set = sets[key] || {}
    for (const d of [set.fetchedFrom, set.fetchedTo, set.fetchedAt]) if (iso(d)) days.add(String(d))
  }
  const sorted = [...days].sort()
  if (sorted.length) rows.push({ id: 'bus-prices', covers: 'أسعار الأتوبيسات', text: 'مواقع شركات الأتوبيس نفسها', url: '', read: sorted[sorted.length - 1], earlier: sorted.slice(0, -1), stamp: '' })
  const cta = ctaBusLines()
  if (cta.lines.length) rows.push(cta.document)
  return rows
}

// Known data conflicts. A row with a conflict prints no reading day until the data is fixed: no day beats a wrong day.
export const TRANSIT_DATA_TO_FIX = [
  { id: 'rail', what: 'تاريخ مجموعة أسعار القطارات: ملاحظة الداتا بتقول 2 ديسمبر واتقرأت 30 نوفمبر، وفهرس الأسعار فيه كلام عن 8 ديسمبر. لما يتصلح يتكتب التاريخ.' }
]

// The Cairo public bus lines, one row per line, with the fare printed for it. Every one of them comes from the same
// document, so the source and its two days are said once above the list, not repeated under 149 lines.
export function ctaBusLines() {
  const lines = (CAIRO_BUS_TARIFF_LINES || []).map(r => ({
    no: String(r.lineNo || ''),
    from: String(r.from || ''),
    to: String(r.to || ''),
    fare: Array.isArray(r.tariffValuesEGP) && r.tariffValuesEGP.length ? r.tariffValuesEGP.join(' / ') : String(r.tariff || ''),
    page: Number.isFinite(r.documentPage) ? r.documentPage : null
  }))
  const first = (CAIRO_BUS_TARIFF_LINES || [])[0] || {}
  return {
    lines,
    document: {
      id: 'cta-bus-lines',
      covers: 'خطوط الأتوبيس العامة (' + lines.length + ' خط)',
      text: String(first.sourceDocumentTitle || '') + (first.sourceDocumentIssuer ? ' — ' + first.sourceDocumentIssuer : ''),
      url: https(first.sourceDocumentUrl || first.source || ''),
      read: iso(first.reviewedAt) ? String(first.reviewedAt) : '',
      stamp: arDocStamp(first.sourceDocumentDate)
    }
  }
}

function arDocStamp(isoDay) {
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDay || ''))
  if (!m) return ''
  return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1]
}
