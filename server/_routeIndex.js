import { PUBLIC_BUSES, INTERCITY_BUSES, TRAINS, MICROBUS_HUBS, METRO_LINES, BRT_ROUTE, LRT_AND_MONORAIL, GIZA_YARDS } from '../src/data/transit.js'

const fold = value => String(value || '').toLowerCase().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15))
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ٟـ]/g, '')
  .replace(/[^a-z0-9ء-ي]+/g, ' ').trim()
const words = s => fold(s).split(' ').filter(Boolean)
const stops = rows => Array.isArray(rows) ? rows.map(s => typeof s === 'string' ? s : s?.name).filter(Boolean).join(' ← ') : ''
const index = []
function add(kind, id, route, source) {
  const text = [kind, id, route].filter(Boolean).join(' · ').slice(0, 480)
  index.push({ text, kind: fold(kind), keys: new Set(words(text)), number: words(id).find(s => /^\d+$/.test(s)),
    // https stays the default, and http is allowed for one case: an official document that is only served over
    // http (the National Authority for Tunnels page for line 3 answers on http and refuses https). The source is
    // quoted for attribution, never fetched from the app, so a plain-http government page is still the honest
    // answer to "where did this come from" (main, 21 Dec).
    source: /^https?:\/\//.test(source || '') ? source : '' })
}
for (const r of PUBLIC_BUSES) add('أتوبيس', r.no, r.route || [r.from, r.to].join(' ← '), r.source)
for (const r of INTERCITY_BUSES) add('سفر', r.company, [r.from, r.to].join(' ← '), r.url)
for (const r of TRAINS) if (!r.unconfirmed) add('قطار', r.no, stops(r.stops) || r.line, r.source)
for (const r of MICROBUS_HUBS) add('ميكروباص', r.hub, stops(r.routes), r.source)
for (const r of Object.values(GIZA_YARDS)) add('موقف', r.name || r.hub, stops(r.routes), r.source)
// METRO_LINES carries `officialSource` (the line's own document), not `source`: reading only `source`
// sent undefined into add() and every metro row in the index had an empty source (main, 21 Dec).
for (const [key, r] of Object.entries(METRO_LINES)) add('مترو', r.name || key, stops(r.stations || r), r.source || r.officialSource)
for (const r of LRT_AND_MONORAIL) add('قطار خفيف', r.name, stops(r.stations), r.source)
add('BRT', '', stops(BRT_ROUTE.stations), BRT_ROUTE.source)

/** The index the assistant searches, for tests: kind, id, route and the source the row states. */
export function routeIndexRows() {
  return index.map(({ text, kind, source }) => ({ text, kind, source }))
}

export function routeContext(question) {
  const q = fold(question)
  if (!/(قطار|قطر|ميكروباص|موقف|مترو|اتوبيس|باص|خط |مواصلات|اروح|سوبر جيت|brt|lrt|train|bus|metro)/.test(q)) return null
  const number = q.match(/(?:قطار|قطر|خط|اتوبيس|باص|train|bus) (?:رقم )?(\d+)\b/)?.[1]
  const kind = /قطار|قطر|train/.test(q) ? 'قطار' : /اتوبيس|bus/.test(q) ? 'اتوبيس' : ''
  const query = [...new Set(words(q).filter(w => w.length > 2 && !'قطار قطر رقم مدينه محطه مواصلات اروح ازاي اتوبيس ميكروباص مترو'.split(' ').includes(w)))]
  const hits = index.filter(r => (!kind || kind === r.kind) && (!number || r.number === number))
    .map(r => ({ ...r, score: query.filter(w => r.keys.has(w)).length }))
    .filter(r => r.score || number).sort((a,b) => b.score - a.score).slice(0, 4)
  return { matched: hits.length, text: ['دليل المسارات المحلي. النتائج مرشحة فقط. لا تستنتج الأجرة أو المقاعد أو التشغيل منها. لو الخط المطلوب غايب سجّل علامة النقص.',
    ...hits.map(r => r.text)].join('\n').slice(0, 1500) }
}
