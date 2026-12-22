import {BUILTIN as BUILTIN_SERVICES} from '../data/services.js'
import {PRAYER_METHOD_PARAMS} from '../data/prayerMethodParams.js'
import { hasArabicIndicDigits, isValidIsoDate } from './dataValidation.js'
import { contentContradictions } from './contentContradictions.js'
import { uiTextIssue } from './uiText.js'

// Pure logic for dashboard content overrides and strict server publication validation.
// Overrides are validated on read. Anything invalid is skipped and the built-in content is used.
// No network, no Firestore here.
export const CONTENT_KINDS = Object.freeze({
  placeServices:{fields:{serviceIds:'stringList'},key:['itemId']},
  placeCreate:{fields:{serviceId:'string',name:'string',address:'string',hours:'string',phone:'string',url:'string',lat:'coordinate',lng:'coordinate'},key:['itemId']},
  placeDetails: { fields: {name:'string',lat:'coordinate',lng:'coordinate',address:'string',hours:'string',phone:'string',url:'string'}, key:['itemId'] },
  schoolDocumentCreate: { fields: { text: 'string', classification: 'string', serviceId: 'string' }, key: ['itemId','rowId'] },
  schoolDocument: { fields: { text: 'string', classification: 'string', serviceId: 'string' }, key: ['itemId','rowId'] },
  schoolFlow: { fields: { age: 'string', steps: 'stringList' }, key: ['itemId'] },
  schoolGuide: { fields: { title: 'string', points: 'stringList' }, key: ['itemId'] },
  variantLogistics: { fields: { online: 'string', duration: 'string', fees: 'fees' }, key: ['serviceId', 'variantId'] },
  visaCreate: { fields: { country: 'string', countryEn: 'string', intro: 'string', name: 'string', eligibility: 'string', docs: 'stringList', steps: 'stringList', where: 'stringList', caveats: 'stringList' }, key: ['countryId','typeId'] },
  variantCreate: { fields: { name: 'string', docs: 'stringList', steps: 'stringList', note: 'string' }, key: ['serviceId', 'variantId'] },
  variants: { fields: { name: 'string', docs: 'stringList', steps: 'stringList', note: 'string' }, key: ['serviceId', 'variantId'] },
  embassyDetails: { fields: { address: 'string', phone: 'string', hours: 'string', url: 'string' }, key: ['cityId'] },
  embassyNote: { fields: { note: 'string' }, key: ['cityId'] },
  consularGuide: { fields: { docs: 'string', steps: 'stringList', note: 'string' }, key: ['itemId'] },
  travelOverview: { fields: { intro: 'string', visaCentersNote: 'string' }, key: ['countryId'] },
  travelCenter: { fields: { name: 'string', city: 'string', address: 'string', addressNote: 'string' }, key: ['countryId', 'centerId'] },
  visaContact: { fields: { address: 'string', phone: 'string', email: 'string', days: 'string', appointmentHours: 'stringList', note: 'string' }, key: ['countryId', 'typeId'] },
  visaPractical: { fields: { costs: 'visaCosts', medical: 'string' }, key: ['countryId', 'typeId'] },
  visaEligibility: { fields: { eligibility: 'string', caveats: 'stringList' }, key: ['countryId', 'typeId'] },
  visaDocument: { fields: { text: 'string', classification: 'string', issuerText: 'string', issuerUrl: 'string', issuerDirectoryUrl: 'string' }, key: ['countryId', 'typeId', 'rowId'] },
  visaProcedure: { fields: { steps: 'stringList', where: 'stringList' }, key: ['countryId', 'typeId'] },
  visaNote: { fields: { note: 'string' }, key: ['countryId', 'typeId'] },
  // Official lists. Ids are derived from built-in row content (see the *RowId helpers); built-in data files are not changed.
  emergencyNumbers: { fields: { name: 'string', note: 'string' }, key: ['itemId'] },
  schoolPortal: { fields: { name: 'string', url: 'string' }, key: ['itemId'] },
  abroadService: { fields: { name: 'string', url: 'string' }, key: ['itemId'] },
  metroSubscription: { fields: { price: 'string', note: 'string' }, key: ['itemId'] },
  metroLine: { fields: { name: 'string', note: 'string' }, key: ['itemId'] },
  metroStation: { fields: { note: 'string', lat: 'coordinate', lng: 'coordinate' }, key: ['itemId'] },
  // Our own copy and our own links. No source URL is invented for a sentence we wrote, so these kinds carry no
  // sourceUrl/sourceDate requirement - the figure rule does not apply to a statement about ourselves.
  independenceText: { fields: { textAr: 'string', textEn: 'string', shortAr: 'string', shortEn: 'string', checkAr: 'string', checkEn: 'string' }, key: ['itemId'], ownCopy: true },
  officialSource: { fields: { name: 'string', nameEn: 'string', domain: 'string' }, key: ['itemId'] },
  socialLink: { fields: { name: 'string', url: 'string' }, key: ['itemId'], ownCopy: true },
  // Areas that carry times, dates or medical claims. These keep the source rule: the item's own sourceUrl and
  // sourceDate are what let a reader check the sentence, so they are required as for any other factual override.
  nileBusRoute: { fields: { departs: 'string', returns: 'string', duration: 'string' }, key: ['itemId'] },
  nileBusNotice: { fields: { note: 'string', caveats: 'string' }, key: ['itemId'] },
  vaccineEvidenceNote: { fields: { summary: 'string', limit: 'string' }, key: ['itemId'] },
  // A holiday row is keyed by its date. Only a row that already exists can be corrected: adding a holiday is a
  // cabinet decision, not a content edit, and an invented date is the one thing this card must never show.
  holidayRow: { fields: { name: 'string', note: 'string', closes: 'holidayStatus' }, key: ['itemId'] },
  // A string a screen shows. The key must be one the app ships (see uiText.js), and the value may only be shorter
  // than the sentence it replaces, so the layout it was measured against cannot be broken from the dashboard.
  uiText: { fields: { text: 'string' }, key: ['itemId'], ownCopy: true },
  // Live tables (19 Dec 2026). The two tables the panel could not reach: the numbers the device computes prayer
  // times with, and the prices the transport screen prints. Both are corrections of a row the build already
  // ships - the id is looked up in the shipped table before anything is accepted - so a publication can fix a
  // figure but can never invent a method or a trip the app has no screen for.
  prayerMethod: { fields: { fajrAngle: 'angle', ishaAngle: 'angle', ishaMinutes: 'minutes', maghribAngle: 'angle', maghribMinutes: 'minutes', offsetFajr: 'offset', offsetSunrise: 'offset', offsetDhuhr: 'offset', offsetAsr: 'offset', offsetMaghrib: 'offset', offsetIsha: 'offset', name: 'string' }, key: ['itemId'] },
  transportPriceRow: { fields: { price: 'price', departure: 'clock', note: 'string' }, key: ['itemId'] }
})
const MAX_STR = 600
const MAX_LIST = 20
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/
const BAD_TEXT = /<[^>]*>|javascript:|data:text/i
const OFFICIAL_LIST_KINDS = ['emergencyNumbers', 'schoolPortal', 'abroadService', 'metroSubscription', 'metroLine', 'metroStation']
const METRO_SOURCE_KINDS = ['metroSubscription', 'metroLine', 'metroStation']
const METRO_PRICE = /^\d{1,5}(?:\.\d{1,2})?(?: ?[–-] ?\d{1,5}(?:\.\d{1,2})?)? ج$/
const officialHost = host => host === 'gov.eg' || host.endsWith('.gov.eg')

const cleanString = v => (typeof v === 'string' && v.trim() && v.length <= MAX_STR && !BAD_TEXT.test(v) && !hasArabicIndicDigits(v) ? v.trim() : null)

export function validateOverrideItem(item) {
  if (!Object.hasOwn(CONTENT_KINDS, item?.kind)) return null
  const spec = CONTENT_KINDS[item.kind]
  const ids = {}
  for (const k of spec.key) { if (!SAFE_ID.test(String(item[k] || ''))) return null; ids[k] = item[k] }
  let url
  if (spec.ownCopy) {
    // A published sentence or link of ours still needs to be safe, just not sourced.
    if (item.sourceUrl !== undefined || item.sourceDate !== undefined) {
      try { url = new URL(item.sourceUrl) } catch { return null }
      if (url.protocol !== 'https:') return null
      if (!isValidIsoDate(item.sourceDate)) return null
    }
  } else {
    try { url = new URL(item.sourceUrl) } catch { return null }
    if (url.protocol !== 'https:') return null
    if (!isValidIsoDate(item.sourceDate)) return null
  }
  // Credentials in a source are not a source: the row is refused for every kind, the same check the app makes
  // (AppContent.kt reads uri.userInfo on every row), so the two surfaces drop the same row. Before this, only
  // variantLogistics, schoolDocument, visaDocument and the sourced lists looked, and a plain `variants` row with
  // user:pass@ in its sourceUrl passed here while the app refused the whole document.
  if (url && (url.username || url.password)) return null
  if (item.kind === 'variantLogistics' && (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password)) return null
  const patch = {}
  for (const [field, type] of Object.entries(spec.fields)) {
    const v = item.patch?.[field]
    if (v === undefined) continue
    if(type==='holidayStatus'){if(!['expected','confirmed'].includes(v))return null;patch[field]=v}
    else if(type==='visaCosts'){
      if(!Array.isArray(v)||!v.length||v.length>20)return null
      const rows=v.map(row=>{
        if(!row||typeof row!=='object'||Object.keys(row).some(k=>!['label','amount','kind','state','note'].includes(k)))return null
        const label=cleanString(row.label),amount=cleanString(row.amount),note=row.note===undefined?undefined:cleanString(row.note)
        if(!label||!amount||(row.note!==undefined&&!note)||!['base','appointment','extra','total','other'].includes(row.kind)||!['source-stated','unknown','conflict','undated'].includes(row.state))return null
        if(row.state==='unknown'&&amount!=='غير متاح')return null
        return {label,amount,kind:row.kind,state:row.state,...(note?{note}:{})}
      })
      if(rows.some(row=>!row))return null
      patch[field]=rows
    }
    else if (type === 'fees') {
      if (!Array.isArray(v) || !v.length || v.length > 12) return null
      const fees = v.map(row => {
        if (!row || typeof row !== 'object' || Object.keys(row).some(key => !['label','price','state'].includes(key)) || !['current','unconfirmed','undated','conflict','reported','not_published'].includes(row.state)) return null
        const label = cleanString(row.label), price = cleanString(row.price)
        // current takes a digits-only amount, or the exact words the authority uses for a zero fee.
        // Exact equality on purpose: if any non-numeric text passed, every vague string would show untagged.
        const currentPrice = price === 'بدون رسوم' || /^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(price)
        if (row.state === 'current' && (!price || !currentPrice)) return null
        return label && price ? { label, price, state: row.state } : null
      })
      if (fees.some(row => !row)) return null
      if (fees.some(row => row.state === 'current') && !(url.hostname === 'gov.eg' || url.hostname.endsWith('.gov.eg'))) return null
      patch[field] = fees
    }
    else if (type === 'coordinate') {if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>(field==='lat'?90:180))return null;patch[field]=v}
    // A prayer angle is the sun's depth below the horizon: nothing outside 0-30 degrees is a method anyone
    // publishes. Minutes are a count from Maghrib (Isha) or a correction, and a correction larger than half an
    // hour would move a prayer past its neighbour rather than align it with a published table.
    else if (type === 'angle') { if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 30) return null; patch[field] = Math.round(v * 10) / 10 }
    else if (type === 'minutes') { if (!Number.isInteger(v) || v < 0 || v > 180) return null; patch[field] = v }
    else if (type === 'offset') { if (!Number.isInteger(v) || v < -30 || v > 30) return null; patch[field] = v }
    // A fare is whole pounds: the operator's own pages quote pounds, and a fraction of a pound is a misread
    // unit (the Super Jet rows that arrived in piastres had to be divided by 100).
    else if (type === 'price') { if (!Number.isInteger(v) || v < 1 || v > 100000) return null; patch[field] = v }
    else if (type === 'clock') { if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return null; patch[field] = v }
    else if (type === 'string') { const s = cleanString(v); if (s === null) return null; patch[field] = s }
    else {
      if (!Array.isArray(v) || !v.length || v.length > MAX_LIST) return null
      const list = v.map(cleanString)
      if (list.some(x => x === null)) return null
      patch[field] = list
    }
  }
  if(['schoolDocument','schoolDocumentCreate'].includes(item.kind)&&(!patch.text||!['document','guidance'].includes(patch.classification)||(patch.classification==='guidance'&&patch.serviceId)||item.sourceDate>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})||url.username||url.password))return null
  if(item.kind==='schoolDocumentCreate'&&!/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(ids.rowId))return null
  if (item.kind === 'visaDocument' && (!['document','guidance'].includes(patch.classification) || !patch.text || item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password)) return null
  if (['placeDetails','schoolFlow','schoolGuide','visaProcedure','visaEligibility','visaPractical','consularGuide','travelOverview','travelCenter','visaContact'].includes(item.kind) && (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password)) return null
  if (item.kind === 'visaContact') {
    if (patch.phone && (!/^\+?[\d ()-]{6,35}$/.test(patch.phone) || (patch.phone.match(/\d/g) || []).length < 6)) return null
    if (patch.email && (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(patch.email) || patch.email.length>254)) return null
    if (patch.appointmentHours && patch.appointmentHours.some(value=>!/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(value)||value.slice(0,5)>=value.slice(6))) return null
  }
  if (item.kind === 'visaDocument' && ['issuerText','issuerUrl','issuerDirectoryUrl'].some(key=>key in patch)) {
    if (patch.classification !== 'document' || !patch.issuerText || !patch.issuerUrl) return null
    for (const key of ['issuerUrl','issuerDirectoryUrl']) if (patch[key]) {
      try { const source=new URL(patch[key]);if(source.protocol!=='https:'||source.username||source.password)return null }catch{return null}
    }
  }
  if(['placeDetails','placeCreate'].includes(item.kind)&&(('lat' in patch)!==('lng' in patch)||patch.lat===0&&patch.lng===0))return null
  if (['embassyDetails','placeDetails','placeCreate'].includes(item.kind)) {
    if (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password) return null
    if (patch.phone && (!/^\+?[\d ()-]{6,35}$/.test(patch.phone) || (patch.phone.match(/\d/g) || []).length < 6)) return null
    if (patch.url) { try { const site = new URL(patch.url); if (site.protocol !== 'https:' || site.username || site.password) return null } catch { return null } }
  }
  if(item.kind==='placeServices'&&(!patch.serviceIds||new Set(patch.serviceIds).size!==patch.serviceIds.length||item.sourceDate>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})||url.username||url.password))return null
  if(item.kind==='placeCreate'&&(!/^custom-office-[a-z0-9][a-z0-9-]{0,31}$/.test(item.itemId)||!['serviceId','name','address','hours'].every(k=>patch[k])))return null
  if (item.kind === 'variantCreate' && (!['name','docs','steps','note'].every(key=>Object.hasOwn(patch,key)) || new Set(patch.docs||[]).size!==(patch.docs||[]).length || !/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(ids.variantId) || item.sourceDate > new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'}) || url.username || url.password)) return null
  if(item.kind==='visaCreate'&&(!Object.keys(CONTENT_KINDS.visaCreate.fields).every(key=>Object.hasOwn(patch,key))||!/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(ids.typeId)||item.sourceDate>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})||url.username||url.password||new Set(patch.docs||[]).size!==(patch.docs||[]).length))return null
  if (OFFICIAL_LIST_KINDS.includes(item.kind)) {
    if (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password) return null
    const host = url.hostname.toLowerCase()
    if (item.kind === 'emergencyNumbers' && !officialHost(host)) return null
    if (METRO_SOURCE_KINDS.includes(item.kind) && !(officialHost(host) || host === 'mobilitycairo.com' || host.endsWith('.mobilitycairo.com'))) return null
    if (item.kind === 'metroSubscription' && patch.price && !METRO_PRICE.test(patch.price)) return null
    if (item.kind === 'metroStation' && (('lat' in patch) !== ('lng' in patch) || (patch.lat === 0 && patch.lng === 0))) return null
    if (patch.url) {
      try { const site = new URL(patch.url); if (site.protocol !== 'https:' || site.username || site.password || site.port || /^[\d.]+$/.test(site.hostname) || site.hostname.includes(':')) return null } catch { return null }
    }
  }
  const sourcedArea = ['nileBusRoute','nileBusNotice','vaccineEvidenceNote','holidayRow'].includes(item.kind)
  if (sourcedArea && (item.sourceDate > new Date().toLocaleDateString('en-CA', {timeZone:'Africa/Cairo'}) || url.username || url.password)) return null
  if (item.kind === 'holidayRow' && (!isValidIsoDate(item.itemId) || !officialHost(url.hostname) || !patch.closes)) return null
  if (item.kind === 'vaccineEvidenceNote' && !(url.hostname === 'edaegypt.gov.eg' || url.hostname.endsWith('.edaegypt.gov.eg'))) return null
  if (!Object.keys(patch).length) return null
  if (item.kind === 'uiText' && uiTextIssue(ids.itemId, patch.text)) return null
  // A prayer row is only a method the build ships, and it has to keep a computable shape: Fajr is the angle
  // every method needs, and an Isha is either an angle or a count of minutes, never neither.
  if (item.kind === 'prayerMethod') {
    const shipped = PRAYER_METHOD_PARAMS[Number(ids.itemId)]
    if (!shipped || shipped.local === false) return null
    if (!Number.isFinite(patch.fajrAngle)) return null
    if (!Number.isFinite(patch.ishaAngle) && !Number.isFinite(patch.ishaMinutes)) return null
    if (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password) return null
  }
  // A transport row is corrected with its price; a departure or a note may travel with it.
  if (item.kind === 'transportPriceRow') {
    if (!Number.isInteger(patch.price)) return null
    if (item.sourceDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) || url.username || url.password) return null
  }
  if (Object.keys(item.patch || {}).some(f => !(f in spec.fields))) return null
  // Our own copy carries no invented source: it is a statement about us, not a claim about the world.
  return { kind: item.kind, ...ids, patch, ...(url ? { sourceUrl: url.href } : {}), ...(item.sourceDate ? { sourceDate: item.sourceDate } : {}) }
}

export function validateContentDocument(doc) {
  if (doc?.schemaVersion !== 1 || !Array.isArray(doc.items)) return { items: [], rejected: Array.isArray(doc?.items) ? doc.items.length : 0 }
  const items = []
  let rejected = 0
  for (const raw of doc.items.slice(0, 500)) { const ok = validateOverrideItem(raw); if (ok) items.push(ok); else rejected++ }
  return { items, rejected }
}

// Returns a new list of base rows with valid overrides applied. Never mutates `base`. Each patched row keeps
// a `contentSource` so the UI can show where live text came from.
export function applyItemOverrides(baseRows, items, kind, idOf) {
  const byId = new Map(items.filter(i => i.kind === kind).map(i => [idOf(i), i]))
  return baseRows.map(row => {
    const hit = byId.get(row.__key)
    return hit ? { ...row, ...hit.patch, contentSource: { url: hit.sourceUrl, date: hit.sourceDate } } : row
  })
}

// Read path: settings/appContent -> { schemaVersion:1, items }. Idempotent, because the config hook caches the normalized value and normalizes it again on the next start. Never throws. null or a bad document gives no overrides.
export function normalizeAppContent(raw) {
  const { items } = validateContentDocument(raw)
  return { schemaVersion: 1, items }
}

// A document that exists but validates to nothing usable is not a publication: it is a damaged one. The config hook
// asks this before it stores anything (see configPublication.js), because the normalized value alone cannot tell the
// two apart - both are { items: [] } - and storing the damaged one would blank the overrides already on the device
// until the next read window. An absent document is not damaged; an explicitly empty one is a real publication.
export function appContentRefused(raw) {
  if (raw === null || raw === undefined) return false
  const { items, rejected } = validateContentDocument(raw)
  if (items.length > 0) return false
  return rejected > 0 || raw?.schemaVersion !== 1 || !Array.isArray(raw?.items)
}
normalizeAppContent.refused = appContentRefused

// Applies valid `variants` overrides over the built-in VARIANTS map. Returns a new map. Never mutates `base`.
// Existing override kinds cannot create identities. Explicit variantCreate items append separately validated custom identities.
export function mergeVariantOverrides(base, items) {
  const additions=(items||[]).filter(i=>i.kind==='variantCreate').map(validateOverrideItem).filter(Boolean)
  let merged=base
  for(const hit of additions){
    if(!BUILTIN_SERVICES.some(service=>service.id===hit.serviceId) || (base[hit.serviceId]||[]).some(v=>v.id===hit.variantId) || (merged[hit.serviceId]||[]).some(v=>v.id===hit.variantId))continue
    if(merged===base)merged={...base}
    merged[hit.serviceId]=[...(merged[hit.serviceId]||[]),{id:hit.variantId,...hit.patch,customVariant:true,dashboardFields:Object.keys(hit.patch),documentKeys:hit.patch.docs.map(text=>'custom-'+Array.from(text).map(c=>c.codePointAt(0).toString(16)).join('-')),fees:[{label:'رسوم الحالة الجديدة غير مؤكدة',price:'غير مؤكد',state:'unconfirmed'}],online:'طريقة التقديم للحالة الجديدة غير مؤكدة؛ راجع المصدر الرسمي.',duration:'غير مؤكدة',contentSource:{url:hit.sourceUrl,date:hit.sourceDate}}]
  }
  base=merged
  const hits = (items || []).filter(i => ['variants', 'variantLogistics'].includes(i.kind)).map(validateOverrideItem).filter(Boolean)
  if (!hits.length) return base
  const out = { ...base }
  for (const hit of hits) {
    const list = out[hit.serviceId]
    if (!Array.isArray(list)) continue
    let changed = false
    const next = list.map(v => {
      if (v.id !== hit.variantId || v.goto) return v
      changed = true
      return { ...v, ...hit.patch, dashboardFields: [...new Set([...(v.dashboardFields || []), ...Object.keys(hit.patch)])], [hit.kind === 'variantLogistics' ? 'logisticsSource' : 'contentSource']: { url: hit.sourceUrl, date: hit.sourceDate } }
    })
    if (changed) out[hit.serviceId] = next
  }
  return out
}

// Upserts one validated item into a document's item list (one entry per key). Returns { items } or null when invalid.
export function upsertContentItem(items, rawItem) {
  const item = validateOverrideItem(rawItem)
  if (!item) return null
  const spec = CONTENT_KINDS[item.kind]
  const same = i => i.kind === item.kind && spec.key.every(k => i[k] === item[k])
  return { items: [...(items || []).filter(i => !same(i)), item] }
}

// A reviewer who fixes two request types should publish them together, not save, publish, save, publish (Ahmed's plan,
// section 6 item 1). The screen collects the changes, and this applies them in the order they were added: the last edit
// to the same item wins, because that is the one the reviewer saw last. An entry that does not validate is dropped and
// named, never silently skipped - a cart that quietly loses one of its items publishes less than it showed.
export function applyContentCart(items, entries) {
  let next = items || []
  const dropped = []
  let applied = 0
  for (const entry of entries || []) {
    const item = { kind: 'variants', serviceId: entry?.serviceId, variantId: entry?.variantId, patch: entry?.patch || {}, sourceUrl: entry?.sourceUrl || '', sourceDate: entry?.sourceDate || '' }
    const result = upsertContentItem(next, item)
    if (!result) { dropped.push(entry?.serviceId + '/' + entry?.variantId); continue }
    next = result.items
    applied += 1
  }
  return { items: next, applied, dropped }
}

// --- Live tables -----------------------------------------------------------------------------------------
// The prayer rows the panel published, keyed by method id, for data/prayerMethodParams.js to merge over the
// shipped table. Every row is re-validated here: a stored document is not trusted just because it was written,
// and a row that stops validating falls back to the angle the build ships.
export function prayerMethodOverrideMap(items) {
  const out = {}
  for (const raw of items || []) {
    if (raw?.kind !== 'prayerMethod') continue
    const item = validateOverrideItem(raw)
    if (item) out[item.itemId] = item.patch
  }
  return out
}

// The transport rows the panel corrected, applied over the snapshot rows the screen loaded. A row keeps its own
// operator, route and dates: the correction replaces the price and, when given, the departure and the note, and
// carries the source it was read from so the screen can print it beside the figure.
export function mergeTransportPriceRows(rows, items) {
  const byId = new Map()
  for (const raw of items || []) {
    if (raw?.kind !== 'transportPriceRow') continue
    const item = validateOverrideItem(raw)
    if (item) byId.set(item.itemId, item)
  }
  if (!byId.size || !Array.isArray(rows)) return rows
  return rows.map(row => {
    const hit = byId.get(row?.id)
    if (!hit) return row
    return {
      ...row,
      startFrom: hit.patch.price,
      ...(hit.patch.departure ? { earliestDeparture: hit.patch.departure } : {}),
      ...(hit.patch.note ? { priceNote: hit.patch.note } : {}),
      priceSource: { url: hit.sourceUrl, date: hit.sourceDate }
    }
  })
}

// Embassy/consulate id used by embassyNote overrides: the English city name lowercased, non-alphanumerics to '-'.
export const embassyCityId = cityEn => String(cityEn || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
// Returns the valid embassyNote override for a city, or null. A note is extra dated text only: it never replaces address, phone or hours.
export function embassyNoteFor(items, cityEn) {
  const id = embassyCityId(cityEn)
  return (items || []).find(i => i.kind === 'embassyNote' && i.cityId === id) || null
}
export function visaNoteFor(items, countryId, typeId) {
  return (items || []).find(i => i.kind === 'visaNote' && i.countryId === countryId && i.typeId === typeId) || null
}

// Write-side validation is strict. Read-side compatibility must never silently
// turn an invalid or truncated input into a successful publication.
export function validateAppContentPublication(input) {
  const plain = value => value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value))
  if (!plain(input) || !Object.hasOwn(input, 'schemaVersion') || !Object.hasOwn(input, 'items') || input.schemaVersion !== 1 ||
      !Array.isArray(input.items) || input.items.length > 500 ||
      Object.keys(input).some(key => !['schemaVersion', 'items'].includes(key))) return null
  const items = [], seen = new Set()
  for (const raw of input.items) {
    if (!plain(raw) || !Object.hasOwn(raw, 'kind') || !plain(raw.patch)) return null
    const item = validateOverrideItem(raw)
    if (!item) return null
    const spec = CONTENT_KINDS[item.kind]
    if (Object.keys(raw.patch).some(field => !Object.hasOwn(spec.fields, field))) return null
    const allowed = new Set(['kind', ...spec.key, 'patch', 'sourceUrl', 'sourceDate'])
    const required = spec.ownCopy ? ['kind',...spec.key,'patch'] : [...allowed]
    if (required.some(key => !Object.hasOwn(raw, key)) || Object.keys(raw).some(key => !allowed.has(key)) || spec.key.some(key => typeof raw[key] !== 'string')) return null
    if(item.sourceUrl){
      const source = new URL(item.sourceUrl)
      if (source.username || source.password || item.sourceUrl.length > 2048) return null
    }
    const key = JSON.stringify([item.kind, ...spec.key.map(field => item[field])])
    if (seen.has(key)) return null
    seen.add(key)
    items.push(item)
  }
  // A document whose own rows contradict each other does not publish. The reviewer sees the named pairs first,
  // because the alternative is a screen that tells a person two different things.
  if (contentContradictions(items).length) return null
  if (new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, items })).length > 750 * 1024) return null
  return { schemaVersion: 1, items }
}

// Procedure-only override. Checklist identities, eligibility, fees and medical claims remain built-in.
export function visaProcedureFor(items, countryId, typeId) {
  return (items || []).map(validateOverrideItem).find(item => item?.kind === 'visaProcedure' && item.countryId === countryId && item.typeId === typeId) || null
}

// Eligibility and caution text stays separate from checklist/procedure/medical/fee evidence.
export function visaEligibilityFor(items, countryId, typeId) {
  return (items || []).map(validateOverrideItem).find(item => item?.kind === 'visaEligibility' && item.countryId === countryId && item.typeId === typeId) || null
}

export function consularGuideFor(items, itemId) {
  return (items || []).map(validateOverrideItem).find(item => item?.kind === 'consularGuide' && item.itemId === itemId) || null
}

export function visaPracticalFor(items,countryId,typeId){
 return(items||[]).map(validateOverrideItem).find(item=>item?.kind==='visaPractical'&&item.countryId===countryId&&item.typeId===typeId)||null
}

// Explicit sourced additions only. Built-in identities are never replaced by creation records.
export function mergeVisaCreations(base,items=[]){
 const out=base.map(g=>({...g,types:[...g.types],sources:[...g.sources]}))
 for(const hit of items.filter(i=>i.kind==='visaCreate').map(validateOverrideItem).filter(Boolean)){
  let g=out.find(g=>g.id===hit.countryId)
  if(!g){if(!/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(hit.countryId))continue;g={id:hit.countryId,country:hit.patch.country,countryEn:hit.patch.countryEn,intro:hit.patch.intro,readAt:hit.sourceDate,sources:[],types:[],customCountry:true};out.push(g)}
  if(g.types.some(t=>t.id===hit.typeId))continue
  const sourceId='created-'+hit.typeId
  g.sources.push({id:sourceId,name:'مصدر الحالة المضافة من الداشبورد',url:hit.sourceUrl,kind:'admin-source'})
  const sourced=text=>({text,src:[sourceId]})
  g.types.push({id:hit.typeId,name:hit.patch.name,customVisa:true,creationSource:{url:hit.sourceUrl,date:hit.sourceDate},eligibility:sourced(hit.patch.eligibility),documents:hit.patch.docs.map(sourced),steps:hit.patch.steps.map(sourced),where:hit.patch.where.map(sourced),caveats:hit.patch.caveats,costs:[{label:'الرسوم والإجمالي للحالة الجديدة',amount:'غير متاح',unknown:true,state:'unknown',kind:'total',src:[]}],medical:{text:'متطلبات الفحص الطبي للحالة الجديدة غير موثقة هنا؛ راجع الجهة المختصة.',src:[]}})
 }
 return out
}

// Removing a custom case also removes its dependent logistics, in one reviewed publication.
export function removeContentItem(items,target){
 const spec=CONTENT_KINDS[target.kind];if(!spec)return items
 return items.filter(row=>!(row.kind===target.kind&&spec.key.every(key=>row[key]===target[key]))&&!(target.kind==='variantCreate'&&row.kind==='variantLogistics'&&row.serviceId===target.serviceId&&row.variantId===target.variantId))
}


// Stable ids for official-list rows. Derived from built-in row content so the built-in data files stay unchanged.
// A row whose built-in content changes simply stops matching its old override (safe default: built-in text shows).
const fnv = text => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(16).padStart(8, '0') }
export const emergencyRowId = number => 'em-' + String(number).replace(/[^0-9]/g, '')
export const schoolPortalRowId = url => 'sp-' + fnv(String(url))
export const abroadServiceRowId = url => 'as-' + fnv(String(url))
export const metroStationRowId = name => 'mst-' + fnv(String(name))
export const metroSubscriptionRowId = (group, label) => 'ms-' + fnv(String(group) + '|' + String(label))

const validHits = (items, kind) => new Map((items || []).map(validateOverrideItem).filter(item => item?.kind === kind).map(item => [item.itemId, item]))
const source = hit => ({ url: hit.sourceUrl, date: hit.sourceDate })

// EMERGENCY rows are [name, number, note]. The number is never overridden. A fourth element carries the source.
export function mergeEmergencyOverrides(base, items) {
  const hits = validHits(items, 'emergencyNumbers')
  if (!hits.size) return base
  return base.map(row => {
    const hit = hits.get(emergencyRowId(row[1]))
    return hit ? [hit.patch.name ?? row[0], row[1], hit.patch.note ?? row[2], source(hit)] : row
  })
}

export function mergeSchoolPortalOverrides(base, items) {
  const hits = validHits(items, 'schoolPortal')
  if (!hits.size) return base
  return base.map(row => { const hit = hits.get(schoolPortalRowId(row.url)); return hit ? { ...row, ...hit.patch, contentSource: source(hit) } : row })
}

export function mergeAbroadServiceOverrides(base, items) {
  const hits = validHits(items, 'abroadService')
  if (!hits.size) return base
  return base.map(row => { const hit = hits.get(abroadServiceRowId(row.url)); return hit ? { ...row, ...hit.patch, contentSource: source(hit) } : row })
}

export function mergeMetroSubscriptionOverrides(base, items) {
  const hits = validHits(items, 'metroSubscription')
  if (!hits.size) return base
  return base.map(group => ({ ...group, items: group.items.map(row => { const hit = hits.get(metroSubscriptionRowId(group.group, row.label)); return hit ? { ...row, ...hit.patch, contentSource: source(hit) } : row }) }))
}

// Metro lines are keyed by their built-in id (line1..line4). Only the display name and a note can change; stations, order and colour stay as built.
export function mergeMetroLineOverrides(base, items) {
  const hits = validHits(items, 'metroLine')
  if (!hits.size) return base
  return Object.fromEntries(Object.entries(base).map(([id, line]) => { const hit = hits.get(id); return [id, hit ? { ...line, ...hit.patch, contentSource: source(hit) } : line] }))
}

// Metro stations are keyed by a hash of the built-in name. The name is a route key and never changes; only a note and a coordinate pair can. The unconfirmed-coordinates flag is never cleared from here.
export function mergeMetroStationOverrides(base, items) {
  const hits = validHits(items, 'metroStation')
  if (!hits.size) return base
  return base.map(station => { const hit = hits.get(metroStationRowId(station.name)); return hit ? { ...station, ...hit.patch, contentSource: source(hit) } : station })
}


// The areas that used to be compiled into the app. Each one reads the published key first and falls back to what
// shipped in the build, so a screen can be corrected without a release.
export function mergeIndependenceOverrides(base, items) {
  const hit = (items || []).map(validateOverrideItem).filter(Boolean).find(item => item.kind === 'independenceText' && item.itemId === 'main')
  return hit ? { ...base, ...hit.patch } : base
}

// A published official source is keyed by its domain, which is also what the list is sorted and de-duplicated by.
// A row that carries a published override also carries where it came from, as a fourth element {url,date}: a list of
// official sources that hides its own source is the one screen where a reader most needs to see it. Built-in rows stay
// three elements and claim no source, because there is nothing to cite for text that ships with the app.
export function mergeOfficialSourceOverrides(base, items) {
  const hits = (items || []).map(validateOverrideItem).filter(Boolean).filter(item => item.kind === 'officialSource')
  if (!hits.length) return base
  const out = base.map(row => [...row])
  const index = new Map(out.map((row, i) => [row[0], i]))
  for (const hit of hits) {
    const domain = hit.patch.domain || hit.itemId
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) continue
    const row = [domain, hit.patch.name || out[index.get(domain)]?.[1] || domain, hit.patch.nameEn || out[index.get(domain)]?.[2] || domain, { url: hit.sourceUrl, date: hit.sourceDate }]
    if (index.has(domain)) out[index.get(domain)] = row
    else { index.set(domain, out.length); out.push(row) }
  }
  return out
}

// Social profiles: the built-in four are defaults; a published key can rename, repoint or add one.
export function mergeSocialLinkOverrides(base, items) {
  const hits = (items || []).map(validateOverrideItem).filter(Boolean).filter(item => item.kind === 'socialLink')
  if (!hits.length) return base
  const out = base.map(row => ({ ...row }))
  const index = new Map(out.map((row, i) => [row.name.toLowerCase(), i]))
  for (const hit of hits) {
    const name = hit.patch.name || hit.itemId
    let url
    try { url = new URL(hit.patch.url || '') } catch { continue }
    if (url.protocol !== 'https:' || url.username || url.password) continue
    const row = { ...(out[index.get(name.toLowerCase())] || {}), name, url: url.toString() }
    if (index.has(name.toLowerCase())) out[index.get(name.toLowerCase())] = row
    else { index.set(name.toLowerCase(), out.length); out.push(row) }
  }
  return out
}


// The Nile bus card: per-route times patched by route id, and the card's own note and caveats patched as a whole.
export function mergeNileBusOverrides(base, items) {
  const hits = (items || []).map(validateOverrideItem).filter(Boolean)
  const routes = new Map(hits.filter(hit => hit.kind === 'nileBusRoute').map(hit => [hit.itemId, hit]))
  const notice = hits.find(hit => hit.kind === 'nileBusNotice' && hit.itemId === 'main')
  if (!routes.size && !notice) return base
  return {
    ...base,
    ...(notice ? {...notice.patch, contentSource: {url:notice.sourceUrl,date:notice.sourceDate}} : {}),
    routes: (base.routes || []).map(route => {
      const hit = routes.get(route.id)
      return hit ? { ...route, ...hit.patch, contentSource: { url: hit.sourceUrl, date: hit.sourceDate } } : route
    })
  }
}

// Vaccine evidence: the summary and the limits are what a parent reads before acting, so a published correction
// keeps the reader's trail - the item's source replaces nothing, it is shown as where the correction came from.
export function mergeVaccineEvidenceOverrides(base, items) {
  const hits = (items || []).map(validateOverrideItem).filter(Boolean).filter(hit => hit.kind === 'vaccineEvidenceNote')
  if (!hits.length) return base
  const out = { ...base }
  for (const hit of hits) {
    const row = out[hit.itemId]
    if (!row) continue
    out[hit.itemId] = { ...row, ...hit.patch, contentSource: { url: hit.sourceUrl, date: hit.sourceDate } }
  }
  return out
}


// Holidays: rename or annotate an existing row, never invent one. The date is the key, so a row that is not already
// in the built-in list cannot be created here.
export function mergeHolidayOverrides(base, items) {
  const hits = new Map((items || []).map(validateOverrideItem).filter(Boolean).filter(hit => hit.kind === 'holidayRow').map(hit => [hit.itemId, hit]))
  if (!hits.size) return base
  return base.map(row => {
    const hit = hits.get(row.date)
    return hit ? { ...row, ...hit.patch, cabinetDecreeNeeded:hit.patch.closes!=='confirmed', contentSource: { url: hit.sourceUrl, date: hit.sourceDate } } : row
  })
}
