// The three bundled transport tables the app ships with (microbus lines, the Giza governorate documents, and the
// CTA printed route table) are read-only here on purpose. They are source documents, not catalogue rows: the
// dashboard's job for now is to let the owner see what the app is actually showing and search it, before any write
// path exists. Every row keeps the id its own source file gives it, so a later correction can point at it without a
// second identity.
//
// No network, no Firestore, no React: the screen and the tests both read this module.
import { MICROBUS_LINES } from '../data/microbusLines.js'
import { CTA_PRINTED_ROUTES } from '../data/ctaPrintedRoutes.js'
import { gizaRows } from '../utils/gizaLines.js'
import { cairoTerminalTargetId, gizaTargetId, microbusTargetId, trainTargetId } from '../utils/bundledTransitCorrections.js'
import { TRAINS } from '../data/transit.js'
import { CAIRO_TERMINAL_STATIONS } from '../data/cairoTerminalStations.js'
import { GOVERNORATE_TARIFFS } from '../data/governorateTariffs.js'
import { governorateTariffTargetId } from '../utils/bundledTransitCorrections.js'

export const BUNDLED_TRANSIT_KINDS = Object.freeze(['microbus', 'giza', 'cta', 'train', 'cairoterm', 'govtariff'])

const clean = value => (value == null ? '' : String(value)).trim()

// Arabic search folds what a reader would type by hand: the alef forms, the final yaa, the taa marbuta and the
// diacritics a copied line carries. Without this, «الطوايله» finds nothing.
export function foldBundledQuery(value) {
  return clean(value)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

// The train timetable the app ships (801 services: the ENR table and the Tahya Misr table). The identity is what a
// person reads off the row - number, line, departure - because the source rows carry no id of their own.
// Cairo's printed terminal stations: 67 rows that carry an id of their own, so a correction points at that id.
function cairoTerminalRows() {
  return (CAIRO_TERMINAL_STATIONS || []).map(row => ({
    id: cairoTerminalTargetId(row),
    targetId: cairoTerminalTargetId(row),
    kind: 'cairoterm',
    title: clean(row.name),
    detail: clean(row.seq) ? `#${clean(row.seq)}` : '',
    place: '',
    fare: '',
    source: '',
  }))
}

// The governorate tariff decisions: one row per governorate, identified by the governorate itself.
function governorateTariffRows() {
  return (GOVERNORATE_TARIFFS || []).map(row => ({
    id: governorateTariffTargetId(row),
    targetId: governorateTariffTargetId(row),
    kind: 'govtariff',
    title: clean(row.gov),
    detail: clean(row.state),
    place: clean(row.pageLabel),
    fare: Array.isArray(row.fares) ? row.fares.map(f => `${clean(f.label)}: ${clean(f.fare)}`).join(' · ') : '',
    source: clean(row.pageUrl),
  }))
}

function trainRows() {
  return (TRAINS || []).map((row, index) => ({
    id: `train/${index + 1}`,
    targetId: trainTargetId(row),
    kind: 'train',
    title: [clean(row.no), clean(row.line)].filter(Boolean).join(' · '),
    detail: [clean(row.dep), clean(row.arr)].filter(Boolean).join(' → '),
    place: clean(row.type),
    fare: clean(row.price),
    source: clean(row.source),
  }))
}

function microbusRows() {
  return (MICROBUS_LINES || []).map((row, index) => ({
    id: `microbus/${index + 1}`,
    targetId: microbusTargetId(row),
    kind: 'microbus',
    title: [clean(row.stand), clean(row.destination)].filter(Boolean).join(' ← '),
    detail: clean(row.via) || clean(row.standArea),
    place: [clean(row.city), clean(row.standArea)].filter(Boolean).join(' · '),
    // A microbus line carries no fare at all now: the official tariff is not what drivers charge, and printing it next to
    // a line puts a number in front of the customer that they will not pay (Ahmed, 20 Dec 2026).
    fare: '',
    source: Array.isArray(row.sources) && row.sources.length ? clean(row.sources[0]) : '',
    sourceCount: Array.isArray(row.sources) ? row.sources.length : 0,
    // fareDate is the newspaper's own day, not a day this screen reads: the row carries the day it was verified.
    checkedAt: clean(row.verifiedAt),
    badge: clean(row.badge),
    stops: 0,
  }))
}

function gizaBundledRows() {
  return gizaRows().map(row => ({
    id: clean(row.id),
    // The identity the app shows for this line. A correction points at this value, so the dashboard and the reader
    // are talking about the same row (gizaBusRows() prefixes the document's own row id).
    targetId: gizaTargetId(row.id),
    kind: 'giza',
    title: clean(row.company) || clean(row.documentTitle),
    detail: clean(row.route) || [clean(row.from), clean(row.to)].filter(Boolean).join(' ← '),
    place: [clean(row.from), clean(row.to)].filter(Boolean).join(' ← '),
    fare: clean(row.fare),
    source: clean(row.source),
    sourceCount: 1,
    checkedAt: clean(row.checkedAt),
    badge: row.currentOperationConfirmed ? 'تشغيل مؤكد' : 'غير مؤكد',
    stops: Array.isArray(row.stops) ? row.stops.length : 0,
  }))
}

function ctaRows() {
  return (CTA_PRINTED_ROUTES || []).map(row => ({
    id: clean(row.id),
    targetId: clean(row.id),
    kind: 'cta',
    title: clean(row.no) ? `خط ${clean(row.no)}` : clean(row.id),
    detail: clean(row.path),
    place: '',
    fare: '',
    source: '',
    sourceCount: 0,
    checkedAt: '',
    badge: '',
    stops: 0,
    page: row.page == null ? null : row.page,
  }))
}

export function bundledTransitRows(kind) {
  if (kind === 'microbus') return microbusRows()
  if (kind === 'giza') return gizaBundledRows()
  if (kind === 'cta') return ctaRows()
  if (kind === 'train') return trainRows()
  if (kind === 'cairoterm') return cairoTerminalRows()
  if (kind === 'govtariff') return governorateTariffRows()
  return []
}

export function bundledTransitCounts() {
  return BUNDLED_TRANSIT_KINDS.reduce((out, kind) => ({ ...out, [kind]: bundledTransitRows(kind).length }), {})
}

// One row matches when the folded query is inside its folded title, detail, place or id. An empty query matches
// everything, so the screen can open on the whole table.
export function filterBundledTransit(rows, query) {
  const needle = foldBundledQuery(query)
  if (!needle) return rows
  return rows.filter(row => foldBundledQuery([row.title, row.detail, row.place, row.id, row.fare].filter(Boolean).join(' ')).includes(needle))
}

// The source column names the site, not a 90-character URL cut in the middle: the owner reads "أخبار اليوم" and the
// link still opens the exact page. An unknown host keeps its hostname, so a new source never shows a wrong name.
const SOURCE_NAMES = Object.freeze({
  'akhbarelyom.com': 'أخبار اليوم',
  'elwatannews.com': 'الوطن',
  'almasryalyoum.com': 'المصري اليوم',
  'masrawy.com': 'مصراوي',
  'alwafd.news': 'الوفد',
  'vetogate.com': 'فيتو',
  'gamahir.com': 'الجماهير',
  'shbabbek.com': 'شبابيك',
  'ellewa.com': 'اللواء',
  'iqraa24.com': 'إقرأ ٢٤',
  'cairomubasher.com': 'القاهرة مباشر',
  'honamisr.news': 'هنا مصر',
  'prices2day.net': 'برايسز تو داي',
  'nabd.com': 'نبض',
  'nabdapp.com': 'نبض',
  'facebook.com': 'فيسبوك',
  'giza.gov.eg': 'محافظة الجيزة',
  'cairo.gov.eg': 'محافظة القاهرة',
})

export function sourceLabel(url) {
  const text = clean(url)
  if (!text) return ''
  let host = ''
  try { host = new URL(text).hostname.replace(/^www\./i, '').toLowerCase() } catch { return text }
  return SOURCE_NAMES[host] || host
}
