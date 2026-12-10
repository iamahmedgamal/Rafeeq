// Service page template helpers: options, channel, docs, steps with graceful fallback to today's fee rows.
import SOURCE_MAP from '../data/serviceSourceMap.js'
import { formatAmountText } from './fees.js'
const CHANNEL_LABEL = { online: 'أونلاين', office: 'في المكتب', both: 'أونلاين أو مكتب' }
export const channelBadge = c => CHANNEL_LABEL[c] || ''
const AR_DIGITS = /[٠-٩]/g
const latin = s => String(s || '').replace(AR_DIGITS, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
export function shortSpeedLabel(label) {
  const t = String(label || '')
  if (/vip/i.test(t) || /مميز/.test(t)) return 'VIP'
  // Two chips on one screen must not read the same. The civil-status page sells «مستعجلة» (72 ساعة) and «عاجلة في
  // نفس اليوم» side by side, and collapsing both to «مستعجل» gave the screen two identical buttons at 125 and 305.
  if (/عاجل/.test(t)) return 'عاجل'
  if (/مستعجل/.test(t)) return 'مستعجل'
  if (/(3|ثلاث)\s*(أيام|ايام)/.test(latin(t))) return 'في 3 أيام'
  if (/^\s*(عادي|عادية)/.test(t)) return 'عادي'
  // A label is the row's own sentence, and the part that tells two rows apart sits at its end: the insurance
  // screen lost «من يناير 2026» and «لمن أحيل للتقاعد» to a 44-character cut, which left four chips reading
  // «الحد الأدنى لأجر الاشتراك التأميني من يناير…». The chip wraps now, so the label is returned whole.
  return t
}
// Clear duration only: digits plus unit, or explicit range. Never guessed.
export function durationFromLabel(label) {
  // A same-day form prints its waiting time as words, not as a number: the sector page's 305 row says «الاستلام في
  // نفس اليوم», and a chip that shows no time beside it reads as the slowest option when it is the fastest.
  if (/نفس اليوم/.test(String(label || ''))) return 'نفس اليوم'
  const m = latin(label).match(/(?:خلال|في|بعد)\s*(\d+)(?:\s*(?:-|–|إلى|الى)\s*(\d+))?\s*(ساعة|ساعات|يوم|أيام|ايام)/)
  if (!m) return ''
  const unit = /ساع/.test(m[3]) ? 'ساعة' : 'يوم'
  return m[2] ? `${m[1]} إلى ${m[2]} ${unit}` : `${m[1]} ${unit}`
}
export function durationText(o) {
  if (!o || o.durationMin == null) return ''
  const unit = o.durationUnit || 'يوم'
  return o.durationMax != null && o.durationMax !== o.durationMin ? `${o.durationMin} إلى ${o.durationMax} ${unit}` : `${o.durationMin} ${unit}`
}
// Returns [{idx,label,fee,feeTag,duration,channel}] from options[] (new data) or today's fee rows.
export function normalizeOptions(rec, v, fees) {
  const raw = (v && Array.isArray(v.options) && v.options) || (Array.isArray(rec?.options) && rec.options) || null
  if (raw) return raw.map((o, idx) => {
    const fee = Number.isFinite(Number(o.feeEgp)) && o.feeEgp !== null && o.feeEgp !== '' && o.feeState !== 'unconfirmed' ? Number(o.feeEgp) : null
    const range = Array.isArray(o.feeRangeEgp) && o.feeRangeEgp.length === 2 && o.feeState === 'estimate' ? `${o.feeRangeEgp[0]} إلى ${o.feeRangeEgp[1]} جنيه` : ''
    return { idx, label: shortSpeedLabel(o.label), fee: range || (fee == null ? '' : formatAmountText(`${fee} جنيه`)), feeTag: o.feeState === 'estimate' ? 'تقدير' : '', durationTag: o.durationState === 'estimate' && String(o.duration || '').trim() ? 'تقدير' : '', durationNote: String(o.durationNote || ''), duration: String(o.duration || durationText(o)).replace(/^0 إلى (\d+) (يوم|ساعة)/, 'نفس اليوم إلى $1 $2').replace('نفس اليوم إلى 1 ساعة','حتى ساعة'), channel: o.channel || 'unknown' }
  })
  return (fees || []).map((f, idx) => {
    const unconfirmed = f.state === 'unconfirmed' || /غير مؤكد/.test(String(f.price || ''))
    return { idx, label: shortSpeedLabel(f.label), fee: unconfirmed ? '' : formatAmountText((p => (/^\s*[+]?\d[\d.,]*(\s*[-–]\s*\d[\d.,]*)?\s*$/.test(p) ? p.trim().replace(/\s*[-–]\s*/, ' إلى ') + ' جنيه' : p))(String(f.price || ''))), feeTag: f.state === 'estimate' ? 'تقدير' : '', duration: durationFromLabel(f.label), channel: /أونلاين/.test(`${f.label} ${f.price}`) ? 'online' : 'unknown' }
  })
}
// A document entry is either a plain string or {text, condition}. Some research rows carry the condition inside
// the string as «text|condition», and nothing split on the pipe, so the row rendered with the pipe visible:
// «بطاقة قديمة أو تالفة|إن وجدت». The split lives here because this is the one place a doc entry is read.
const docParts = d => {
  if (d && typeof d === 'object') return { text: String(d.text || ''), condition: String(d.condition || ''), citation: String(d.citation || d.cite || ''), citationUrl: String(d.citationUrl || ''), citationAlt: d.citationAlt && d.citationAlt.label ? { label: String(d.citationAlt.label), url: String(d.citationAlt.url || '') } : null }
  const raw = String(d ?? '')
  const at = raw.indexOf('|')
  return at < 0 ? { text: raw, condition: '', citation: '', citationUrl: '', citationAlt: null } : { text: raw.slice(0, at).trim(), condition: raw.slice(at + 1).trim(), citation: '', citationUrl: '', citationAlt: null }
}
export const docText = d => docParts(d).text
// A paper that only applies to some people carries the condition that makes it apply. The screen shows the papers
// everyone brings first, and these behind one fold, so eleven conditional lines do not read as eleven obligations.
export const docIf = d => (d && typeof d === 'object' && typeof d.if === 'string' ? d.if.trim() : '')
// A paper's citation comes from its own field when the data has one. Nothing is inferred by cutting the text:
// a paper's name is its whole sentence, and a step is never shown as if it were a source.
export const docCitation = d => docParts(d).citation.trim()
export const docCitationUrl = d => docParts(d).citationUrl.trim()
export const docCondition = d => docParts(d).condition.slice(0, 20)
// A paper's sources live on the source map: one line, one page that prints it. A row may still carry its own
// citation fields, and those win; otherwise the map answers, so a line never shows a source nobody read.
const mapSources = (id, text) => {
  const entry = (SOURCE_MAP.services || {})[id]
  if (!entry) return []
  const hit = (entry.kept || []).find(k => String(k.text || '').trim() === String(text || '').trim())
  return hit && Array.isArray(hit.sources) ? hit.sources.map(s => ({ label: String(s.title || '').trim(), url: String(s.url || '').trim() })).filter(s => s.label) : []
}
// A government page speaks for itself. Any other host shows its site name and domain in the line itself, so a
// reader knows who is speaking before clicking, and never mistakes a company page for an authority page.
const GOV_HOST = /(^|\.)gov\.eg$/i
// The channel button names where it actually goes: a reader who taps «افتح الخدمة على مصر الرقمية» knows what
// opens, where «افتح المكان الرسمي» left them guessing and made an about page look like the service itself.
export const channelLinkLabel = url => {
  let host = ''
  try { host = new URL(String(url || '')).hostname.replace(/^www\./, '') } catch { return 'افتح صفحة الجهة الرسمية' }
  if (/digital\.gov\.eg$/i.test(host)) return 'افتح الخدمة على مصر الرقمية'
  if (/khadamatmisr\.gov\.eg$/i.test(host)) return 'افتح الخدمة على مركز خدمات مصر'
  if (/moi\.gov\.eg$/i.test(host)) return 'افتح صفحة وزارة الداخلية'
  return 'افتح صفحة الجهة الرسمية'
}
export const sourceLabelWithDomain = (label, url) => {
  const l = String(label || '').trim()
  let host = ''
  try { host = new URL(String(url || '')).hostname.replace(/^www\./, '') } catch { return l }
  if (!host || GOV_HOST.test(host) || l.includes(host)) return l
  return l ? l + ' (' + host + ')' : host
}
export const docSources = (d, serviceId) => {
  const p = docParts(d)
  if (p.citation) {
    const own = [{ label: p.citation, url: p.citationUrl }]
    if (p.citationAlt) own.push({ label: p.citationAlt.label, url: p.citationAlt.url })
    return own.filter(s => s.label)
  }
  return mapSources(serviceId, docText(d))
}

// ---- Research overlay: map researched request types onto repo services/variants by name ----
const STOP = new Set(['سنه', 'سنوات', 'سنة', 'او', 'أو', 'من', 'في', 'على', 'عن', 'مع', 'لو', 'الى', 'إلى', 'اول', 'أول'])
const tok = s => new Set(String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0621-\u064Aa-z0-9 ]+/g, ' ').split(/\s+/).map(w => w.replace(/^ال/, '')).filter(w => w.length > 1 && !STOP.has(w) && !/^[0-9]+$/.test(w)))
const overlap = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n }
const bestOf = (items, name, nameOf) => {
  const t = tok(name)
  const scored = items.map(x => ({ x, s: overlap(t, tok(nameOf(x))) })).sort((m, n) => n.s - m.s)
  if (!scored[0] || scored[0].s < 1) return null
  if (scored[1] && scored[1].s === scored[0].s) return null
  return scored[0].x
}
// Mutual best match: a variant and a researched type pair up only when each is the other's unique best.
export function matchType(types, name, variants) {
  if (!Array.isArray(types) || !types.length) return null
  const t = bestOf(types, name, x => x.type)
  if (!t) return null
  if (Array.isArray(variants) && variants.length) { const back = bestOf(variants, t.type, v => v.name); if (!back || back.name !== name) return null }
  return t
}
const FIELDS = ['options', 'docs', 'steps', 'where', 'channel', 'warning', 'sourceNote', 'sources']
export const researchFields = type => {
  const f = {}
  for (const k of FIELDS) { const val = type[k]; if (Array.isArray(val) ? val.length : (val && val !== 'unknown')) f[k] = val }
  return f
}
// The dashboard owns the catalogue. Research only fills what the dashboard left empty, so an edited record can no
// longer be overwritten by the bundled file. An empty dashboard value is not a value: it falls back to the researched
// row, which carries its own source, and never to a guess and never to an unconfirmed figure.
export const hasServiceValue = value => Array.isArray(value) ? value.length > 0 : typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null
const fieldSet = fields => fields instanceof Set ? fields : new Set(Array.isArray(fields) ? fields : [])
export function resolveServiceField(field, merged, research, dashboardFields) {
  if (fieldSet(dashboardFields).has(field) && hasServiceValue(merged?.[field])) return merged[field]
  if (hasServiceValue(research?.[field])) return research[field]
  return merged?.[field]
}
// A variant the dashboard edited keeps its own values and takes research only for the fields it does not carry.
const dashboardKept = (fields, variant) => {
  const set = fieldSet(variant?.dashboardFields)
  if (!set.size) return fields
  const out = {}
  for (const [key, value] of Object.entries(fields)) if (!(set.has(key) && hasServiceValue(variant[key]))) out[key] = value
  return out
}
// The researched row as catalogue data the dashboard owns, used to move the bundled file into the catalogue once.
// A row without a cited https source is not moved: a researched claim with no source is not a verdict.
export function researchServiceRecord(types) {
  const list = Array.isArray(types) ? types : []
  const type = list.length === 1 ? list[0] : null
  if (!type || typeof type !== 'object') return null
  const sources = (Array.isArray(type.sources) ? type.sources : []).filter(s => s && typeof s.url === 'string' && /^https:\/\//.test(s.url))
  if (!sources.length) return null
  const fields = researchFields(type)
  if (!Object.keys(fields).length) return null
  return { ...fields, sources: sources.map(s => ({ label: String(s.label || ''), url: s.url })) }
}
// Hand-made mappings (parent ruling 30/11): criminal-record fees are by speed, so every purpose variant gets the speed options and keeps its own docs/steps/where.
const MANUAL = {
  'criminal-record': { all: ['options', 'sourceNote', 'sources'] },
  'id-lost': { byName: { 'بطاقة فاقدة': 'بدل فاقد', 'بطاقة تالفة': 'بدل تالف' } },
  'passport-renew': { byName: { 'تجديد جواز منتهي': 'تجديد' } },
  'death-cert': { byName: { 'نسخة جديدة من شهادة وفاة موجودة': 'طلب إلكتروني' } },
  driving: { byName: { 'تجديد رخصة': 'تجديد رخصة قيادة خاصة (10 سنوات)', 'بدل فاقد': 'بدل فاقد أو تالف رخصة قيادة خاصة', 'بدل تالف': 'بدل فاقد أو تالف رخصة قيادة خاصة' } }
}
export function overlayVariants(variants, research) {
  if (!research) return variants
  const out = { ...variants }
  for (const id of Object.keys(variants || {})) {
    const types = research[id]
    if (!types) continue
    const man = MANUAL[id]
    out[id] = variants[id].map(v => {
      if (man) {
        if (man.all) { const t = types[0]; if (!t) return v; const f = dashboardKept(researchFields(t), v); const g = {}; for (const k of man.all) if (f[k] !== undefined) g[k] = f[k]; return { ...v, ...g } }
        if (man.byName && man.byName[v.name]) { const t = types.find(x => x.type === man.byName[v.name]); if (t) return { ...v, ...dashboardKept(researchFields(t), v) } }
      }
      const t = matchType(types, v.name, variants[id]); return t ? { ...v, ...dashboardKept(researchFields(t), v) } : v
    })
  }
  // Services with no hand-made variants but several researched request types: one variant per type that has a cited source.
  // Types without any source stay out. The base guide stays available through its own button.
  const sourced = t => (Array.isArray(t.sources) && t.sources.length > 0) || (Array.isArray(t.options) && t.options.some(o => o && o.source))
  for (const id of Object.keys(research)) {
    if ((variants?.[id] || []).length || id === 'lost-driving-license') continue
    const ok = (research[id] || []).filter(t => t && t.type && sourced(t))
    if (ok.length >= 2) out[id] = ok.map((t, i) => ({ id: 'r' + (i + 1), name: t.type, ...researchFields(t) }))
  }
  return out
}
export function overlayServices(items, variants, research, dashboardFields = {}) {
  if (!research) return items
  return items.map(s => {
    const types = research[s.id]
    if (!types || (variants?.[s.id] || []).length) return s
    // two types (lost / damaged) with identical fee rows: same single option set
    const type = types.length === 1 ? types[0] : s.id === 'lost-driving-license' ? types[0] : null
    if (!type) return s
    const set = dashboardFields[s.id]
    const next = { ...s }
    for (const [key, value] of Object.entries(researchFields(type))) {
      const chosen = resolveServiceField(key, s, { [key]: value }, set)
      if (chosen === undefined) delete next[key]
      else next[key] = chosen
    }
    return next
  })
}
