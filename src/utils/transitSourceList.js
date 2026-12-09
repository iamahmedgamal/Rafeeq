import { TRANSIT_SOURCES, METRO_FARE_SOURCE } from '../data/transit.js'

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
export function transitSourceRows(prices) {
  const rows = []
  const fare = METRO_FARE_SOURCE || {}
  if (https(fare.url)) {
    rows.push({ id: 'metro-fares', covers: 'المترو: أسعار التذاكر', text: 'بوابة محافظة القاهرة', url: https(fare.url), read: iso(fare.checkedAt) ? String(fare.checkedAt) : '', stamp: String(fare.sourceStamp || '') })
  }
  const metro = (TRANSIT_SOURCES || {}).metro
  if (metro && metro.source) rows.push({ id: 'metro-stations', covers: 'المترو: عدد المحطات', text: String(metro.source), url: '', read: '', stamp: String(metro.verifiedAt || '') })
  const rail = (TRANSIT_SOURCES || {}).rail
  if (rail && rail.source) rows.push({ id: 'rail', covers: 'القطارات: المواعيد والأسعار', text: String(rail.source), url: '', read: '', stamp: String(rail.verifiedAt || '') })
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
  return rows
}

// Known data conflicts. A row with a conflict prints no reading day until the data is fixed: no day beats a wrong day.
export const TRANSIT_DATA_TO_FIX = [
  { id: 'rail', what: 'تاريخ مجموعة أسعار القطارات: ملاحظة الداتا بتقول 2 ديسمبر واتقرأت 30 نوفمبر، وفهرس الأسعار فيه كلام عن 8 ديسمبر. لما يتصلح يتكتب التاريخ.' }
]
