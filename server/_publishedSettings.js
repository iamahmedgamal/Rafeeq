import {samePublicationSnapshot} from '../src/admin/publicationSnapshot.js'
import { handleSiteContentPublication } from './_siteContentPublication.js'
import { handleAppContentPublication } from './_appContentPublication.js'
import { profileAssets, ASSET_SIZES, isStudioAssetId } from '../src/utils/profileAssets.js'
import { productCriteria, PRODUCT_REVIEW_DIMENSIONS } from '../src/utils/products.js'
import { cardsStudio, cardsStudioProblem, CARD_PALETTES, CARD_KINDS, CARD_TEMPLATE_LIMIT } from '../src/utils/cardsStudio.js'
import { normalizeTransitFares } from '../src/utils/transitFarePublication.js'
import { isValidHttpsUrl, isValidIsoDate } from '../src/utils/dataValidation.js'
import { liveCardsWithoutDisabled } from '../src/utils/liveControl.js'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
import { randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { ENTITLEMENT_BOUNDS, entitlementPolicy } from '../src/utils/entitlements.js'
import { normalizeBrandOverlay, brandOverlayRow, brandPrefixConflicts, mergeBrandReference, cleanPrefixes, BRAND_OVERLAY_MAX_ROWS, CLEAR_TIERS } from '../src/utils/brandOverlay.js'
import { liveConfiguration } from '../src/utils/liveControl.js'
import { NAVIGATION_TABS, normalizeNavigationDocument } from '../src/utils/navigationDocument.js'
import { normalizeBrandTierDocument, BRAND_TIER_IDS } from '../src/utils/brandTierDocument.js'
import { normalizeBrandAliasesDocument, normalizeBrandLogosDocument, brandDataHash } from '../src/utils/brandDataDocuments.js'
import { prayerCardBackgrounds, presetReady, PRAYER_CARD_HEIGHT, PRAYER_CARD_MAX_BYTES, PRAYER_CARD_PRESETS, PRAYER_CARD_SCHEDULED_LIMIT, PRAYER_CARD_WIDTH } from '../src/utils/prayerCardBackground.js'

export function validatePublication(kind, input) {
  if (kind==='productCriteria') { const value=productCriteria(input);return value&&{required:value.required} }
  if (kind==='brandReference') return normalizeBrandOverlay(input)
  if (kind==='brandTiers') return normalizeBrandTierDocument(input)
  // The two big brand documents: the body is validated here and the hash is computed from the same canonical form the
  // app uses, so a downloaded body can always be checked against the version that describes it.
  if (kind==='brandAliases') return normalizeBrandAliasesDocument(input)
  if (kind==='brandLogos') return normalizeBrandLogosDocument(input)
  // The dashboard publishes the transport authority's fares under its own kind, and they are the same shape as
  // transitFares, so they go through the same validator. The transitFares line below stays byte for byte as it was:
  // another test pins it.
  if (kind==='cairoBusTariff') return normalizeTransitFares(input)
  if (kind==='transitFares') return normalizeTransitFares(input)
  if (kind==='profileAssets') return profileAssets(input)
  if (kind==='cardTemplates') return cardsStudio(input)
  if (kind==='prayerCard') return prayerCardBackgrounds(input)
  // 20 Dec 2026: the tab bar may be edited from the dashboard, so the refusals that protect navigation live here too.
  // The client cannot be the only gate: a document written by hand has to be refused by the app that reads it.
  if (kind==='navigation') return normalizeNavigationDocument(input)
  if (kind==='liveControl') {
    const result = liveConfiguration(input)
    return result && { ...result, states:Object.fromEntries(result.cards.filter(row=>row.state).map(row=>[row.id,row.state])) }
  }
  if (kind!=='entitlements'||input?.schemaVersion!==1) return null
  if(Object.entries(ENTITLEMENT_BOUNDS).some(([key,[min,max]])=>input[key]!==undefined&&(!Number.isInteger(input[key])||input[key]<min||input[key]>max))) return null
  const result=entitlementPolicy(input)
  return result.vaultMiB>=result.documentMiB ? result : null
}

// Which field a refusal is about. This runs only after validatePublication has already refused the same
// input, so it cannot disagree about whether the input is valid; its one job is to name the field,
// because "راجع الحقول والحدود قبل النشر" tells a person no and hides why.
const KIND_FIELDS = {
  brandReference: 'brand, company, tier, source, checkedAt, note',
  cardTemplates: 'templates[].id, title, body, source, palette',
  productCriteria: 'required',
  profileAssets: 'assets[].id, name, kind, access, image',
  liveControl: 'schemaVersion, cards[].id, cards[].state',
  entitlements: 'حدود Free وPro',
  prayerCard: 'default, scheduled[].id, name, preset, image, from, to',
}
const refuse = text => `مفيش نشر: ${text}`
const clean = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max && !/[<>\u0000-\u001f]/.test(value.trim())
const today = () => new Date().toISOString().slice(0, 10)
const rowLabel = (index, brand) => brand ? `الصف رقم ${index + 1} (${brand})` : `الصف رقم ${index + 1}`

function brandReferenceProblem(input) {
  if (input === null || input === undefined) return refuse('قائمة المقاطعة جت فاضية من غير صفوف.')
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.schemaVersion !== 1) return refuse('الحقل schemaVersion في قائمة المقاطعة لازم يكون 1.')
  if (!Array.isArray(input.rows)) return refuse('الصفوف (rows) لازم تكون مصفوفة.')
  const extra = Object.keys(input).find(key => !['schemaVersion', 'rows', 'version', 'publishedAt'].includes(key))
  if (extra) return refuse(`الحقل "${extra}" مش من حقول الوثيقة المعروفة (schemaVersion, rows).`)
  if (input.rows.length > BRAND_OVERLAY_MAX_ROWS) return refuse(`عدد الصفوف ${input.rows.length} أكتر من الحد ${BRAND_OVERLAY_MAX_ROWS}.`)
  const day = today(), seen = new Set()
  for (let i = 0; i < input.rows.length; i++) {
    const raw = input.rows[i]
    const label = rowLabel(i, raw && typeof raw === 'object' && typeof raw.brand === 'string' ? raw.brand.trim() : '')
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return refuse(`${label} مش صف صالح.`)
    const extraField = Object.keys(raw).find(key => !['brand', 'company', 'tier', 'source', 'checkedAt', 'note', 'prefixes'].includes(key))
    if (extraField) return refuse(`الحقل "${extraField}" في ${label} مش من حقول الصف المعروفة.`)
    if (!clean(raw.brand, 80)) return refuse(`اسم العلامة (brand) ناقص أو أطول من 80 حرف في ${label}.`)
    if (!clean(raw.company, 140)) return refuse(`اسم الشركة (company) ناقص أو أطول من 140 حرف في ${label}.`)
    if (!Object.hasOwn(BOYCOTT_TIERS, raw.tier)) return refuse(`التصنيف (tier) "${String(raw.tier ?? '')}" في ${label} مش من التصنيفات المعروفة.`)
    let url = null
    try { url = new URL(String(raw.source ?? '')) } catch { url = null }
    if (!url || url.protocol !== 'https:' || url.username || url.password) return refuse(`المصدر (source) في ${label} لازم يكون لينك https من غير اسم مستخدم أو كلمة سر.`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(raw.checkedAt ?? '')) || String(raw.checkedAt) > day) return refuse(`تاريخ المراجعة (checkedAt) في ${label} لازم يكون بصيغة yyyy-mm-dd ومش في المستقبل.`)
    if (raw.note !== undefined && raw.note !== '' && !clean(raw.note, 900)) return refuse(`الملاحظة (note) في ${label} طويلة أكتر من 900 حرف أو فيها رموز ممنوعة.`)
    if (CLEAR_TIERS.includes(raw.tier) && String(raw.note || '').trim().length < 30) return refuse(`التصنيف "${raw.tier}" في ${label} محتاج ملاحظة (note) فيها أساس القرار، 30 حرف على الأقل.`)
    if (raw.prefixes !== undefined && !cleanPrefixes(raw.prefixes)) return refuse(`البادئات (prefixes) في ${label} لازم تكون أرقام من 9 لـ 12 رقم، 8 بادئات على الأكثر.`)
    const key = canonicalBrandKey(raw.brand)
    if (seen.has(key)) return refuse(`العلامة "${raw.brand.trim()}" مكررة في ${label}.`)
    seen.add(key)
  }
  const rows = input.rows.map(raw => brandOverlayRow(raw, day)).filter(Boolean)
  const conflict = brandPrefixConflicts(mergeBrandReference(BOYCOTT_BRAND_REFERENCE, rows))[0]
  if (conflict) return refuse(`تعارض في البادئات (prefixes) عند "${String(conflict).split(':')[0]}".`)
  return refuse(`قائمة المقاطعة فيها حقل مش صالح من (${KIND_FIELDS.brandReference}).`)
}

function entitlementsProblem(input) {
  if (input?.schemaVersion !== 1) return refuse('الحقل schemaVersion في حدود Free وPro لازم يكون 1.')
  for (const [key, [min, max]] of Object.entries(ENTITLEMENT_BOUNDS)) {
    const number = input[key]
    if (number !== undefined && (!Number.isInteger(number) || number < min || number > max)) return refuse(`${key} لازم يكون رقم صحيح من ${min} لـ ${max}.`)
  }
  const policy = entitlementPolicy(input)
  if (policy.vaultMiB < policy.documentMiB) return refuse(`vaultMiB (${policy.vaultMiB}) لازم يكون أكتر من أو يساوي documentMiB (${policy.documentMiB}).`)
  return refuse(`حدود Free وPro فيها حقل مش صالح من (${KIND_FIELDS.entitlements}).`)
}

function productCriteriaProblem(input) {
  const required = input?.required
  if (!Array.isArray(required)) return refuse('قائمة الخدمات المطلوبة (required) لازم تكون مصفوفة.')
  if (!required.includes('campaign')) return refuse('المفتاح campaign في required لازم يكون موجود.')
  const unknown = required.find(key => !Object.hasOwn(PRODUCT_REVIEW_DIMENSIONS, key))
  if (unknown !== undefined) return refuse(`المفتاح "${unknown}" في required مش من أبعاد المراجعة المعروفة.`)
  return refuse(`قائمة الخدمات المطلوبة (required) فيها حقل مش صالح من (${KIND_FIELDS.productCriteria}).`)
}

function profileAssetsProblem(input) {
  if (input?.schemaVersion !== 1) return refuse('الحقل schemaVersion في أصول البروفايل لازم يكون 1.')
  if (!Array.isArray(input.assets)) return refuse('الحقل assets في أصول البروفايل لازم يكون مصفوفة.')
  if (input.assets.length > 12) return refuse(`عدد الأصول ${input.assets.length} أكتر من الحد 12.`)
  const seen = new Set()
  for (let i = 0; i < input.assets.length; i++) {
    const row = input.assets[i] || {}
    const label = `الأصل رقم ${i + 1}${typeof row.name === 'string' && row.name.trim() ? ` (${row.name.trim().slice(0, 40)})` : ''}`
    if (!(typeof row.name === 'string' && row.name.trim())) return refuse(`الاسم (name) ناقص في ${label}.`)
    if (!isStudioAssetId(row.id)) return refuse(`المعرّف (id) في ${label} لازم يبدأ بـ studio_ وبحروف إنجليزية صغيرة وأرقام وشرطات.`)
    if (seen.has(row.id)) return refuse(`المعرّف (id) "${row.id}" مكرر في ${label}.`)
    if (!Object.hasOwn(ASSET_SIZES, row.kind)) return refuse(`النوع (kind) "${String(row.kind ?? '')}" في ${label} مش معروف.`)
    if (!['free', 'pro'].includes(row.access)) return refuse(`الوصول (access) في ${label} لازم يكون free أو pro.`)
    if (row.motion && !(row.motion === 'pulse' && row.kind !== 'background')) return refuse(`الحركة (motion) في ${label} مش مسموحة للنوع ده.`)
    seen.add(row.id)
    if (!profileAssets({ schemaVersion: 1, assets: [row] })) return refuse(`الصورة (image) في ${label} مش بالقياس المطلوب للنوع ${row.kind}.`)
  }
  return refuse(`أصول البروفايل فيها حقل مش صالح من (${KIND_FIELDS.profileAssets}).`)
}

function cardTemplatesProblem(input) {
  if (input?.schemaVersion !== 1) return refuse('الحقل schemaVersion في بطاقات رفيق لازم يكون 1.')
  if (!Array.isArray(input.templates)) return refuse('الحقل templates في بطاقات رفيق لازم يكون مصفوفة.')
  if (input.templates.length > CARD_TEMPLATE_LIMIT) return refuse(`عدد البطاقات ${input.templates.length} أكتر من الحد ${CARD_TEMPLATE_LIMIT}.`)
  const seen = new Set()
  for (let i = 0; i < input.templates.length; i++) {
    const template = input.templates[i] || {}
    const label = `البطاقة رقم ${i + 1}${template.id ? ` (${template.id})` : ''}`
    if (!/^[a-z0-9_-]{1,40}$/.test(String(template.id ?? ''))) return refuse(`المعرّف (id) في ${label} لازم حروف إنجليزية صغيرة وأرقام وشرطات، 40 حرف على الأكثر.`)
    if (seen.has(template.id)) return refuse(`المعرّف (id) "${template.id}" مكرر في ${label}.`)
    seen.add(template.id)
    if (!(typeof template.title === 'string' && template.title.trim())) return refuse(`العنوان (title) ناقص في ${label}.`)
    if (!(typeof template.body === 'string' && template.body.trim())) return refuse(`النص (body) ناقص في ${label}.`)
    if (!Object.hasOwn(CARD_PALETTES, template.palette)) return refuse(`اللوحة (palette) "${String(template.palette ?? '')}" في ${label} مش معروفة.`)
    if (!isValidHttpsUrl(template.source)) return refuse(`المصدر (source) في ${label} لازم يكون لينك https.`)
    if (template.kind && !Object.hasOwn(CARD_KINDS, template.kind)) return refuse(`النوع (kind) "${template.kind}" في ${label} مش معروف.`)
  }
  // 29 Dec 2026 (main): the studio's rules are the app's rules. `cardsStudioProblem` names the row and the reason,
  // including the kinds and colours the app's reader accepts - a document it would reject is refused here, before a
  // publish that would silently change nothing.
  const studioProblem = cardsStudioProblem(input)
  if (studioProblem) return refuse(studioProblem)
  if (input.daily !== undefined && !cardsStudio(input)) return refuse('بطاقات اليوم (daily) فيها حقل مش صالح.')
  return refuse(`بطاقات رفيق فيها حقل مش صالح من (${KIND_FIELDS.cardTemplates}).`)
}

function liveControlProblem(input) {
  if (input?.schemaVersion !== 1) return refuse('الحقل schemaVersion في التحكم المباشر لازم يكون 1.')
  return refuse(`التحكم المباشر فيه حقل مش صالح من (${KIND_FIELDS.liveControl}).`)
}

function prayerCardProblem(input) {
  if (input === null || input === undefined || typeof input !== 'object' || Array.isArray(input)) return refuse('خلفية كارت الصلاة جت من غير وثيقة صالحة.')
  if (input.schemaVersion !== 1) return refuse('الحقل schemaVersion في خلفية كارت الصلاة لازم يكون 1.')
  const extra = Object.keys(input).find(key => !['schemaVersion', 'default', 'scheduled'].includes(key))
  if (extra) return refuse(`الحقل "${extra}" مش من حقول خلفية كارت الصلاة (schemaVersion, default, scheduled).`)
  if (input.scheduled !== undefined && input.scheduled !== null && !Array.isArray(input.scheduled)) return refuse('الخلفيات بمواعيد (scheduled) لازم تكون مصفوفة.')
  const scheduled = Array.isArray(input.scheduled) ? input.scheduled : []
  if (scheduled.length > PRAYER_CARD_SCHEDULED_LIMIT) return refuse(`عدد الخلفيات بمواعيد ${scheduled.length} أكتر من الحد ${PRAYER_CARD_SCHEDULED_LIMIT}.`)
  const presets = PRAYER_CARD_PRESETS.map(row => row.id).join(', ')
  const rowProblem = (row, label) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return `${label} مش صف صالح.`
    const preset = typeof row.preset === 'string' && row.preset ? row.preset : ''
    const image = typeof row.image === 'string' && row.image ? row.image : ''
    if (preset && image) return `${label} فيه صورة جاهزة وصورة مرفوعة في نفس الوقت. اختار واحدة.`
    if (!preset && !image) return `${label} مش نافع من غير صورة جاهزة (preset) أو صورة مرفوعة (image).`
    if (preset && !PRAYER_CARD_PRESETS.some(item => item.id === preset)) return `الصورة الجاهزة (preset) "${preset}" في ${label} مش موجودة. المتاح: ${presets}.`
    if (preset && !presetReady(preset)) return `الصورة الجاهزة "${preset}" في ${label} لسه ما وصلتش، فمينفعش تتنشر. ارفع صورة أو استنى الصور المرخّصة.`
    if (image) {
      const problem = prayerCardBackgrounds({ schemaVersion: 1, default: { image } })
      if (!problem) return `${label}: الصورة المرفوعة لازم تكون WebP بمقاس ${PRAYER_CARD_WIDTH}×${PRAYER_CARD_HEIGHT} وبحد أقصى ${Math.round(PRAYER_CARD_MAX_BYTES / 1024)} كيلوبايت.`
    }
    return null
  }
  if (input.default !== undefined && input.default !== null) {
    const problem = rowProblem(input.default, 'الخلفية الأساسية')
    if (problem) return refuse(problem)
  }
  const seen = new Set()
  for (let i = 0; i < scheduled.length; i++) {
    const row = scheduled[i] || {}
    const label = `الخلفية رقم ${i + 1}${typeof row.name === 'string' && row.name.trim() ? ` (${row.name.trim().slice(0, 40)})` : ''}`
    const problem = rowProblem(row, label)
    if (problem) return refuse(problem)
    if (!/^[a-z0-9_-]{1,40}$/.test(String(row.id || ''))) return refuse(`المعرّف (id) في ${label} لازم حروف إنجليزية صغيرة وأرقام وشرطات.`)
    if (seen.has(row.id)) return refuse(`المعرّف (id) "${row.id}" مكرر في ${label}.`)
    seen.add(row.id)
    if (!(typeof row.name === 'string' && row.name.trim())) return refuse(`الاسم (name) ناقص في ${label}.`)
    if (!row.from && !row.to) return refuse(`${label} مش محتاجة موعد، فمكانها الخلفية الأساسية مش الخلفيات بمواعيد.`)
    for (const [key, value] of [['from', row.from], ['to', row.to]]) {
      if (value !== undefined && value !== '' && !isValidIsoDate(value)) return refuse(`التاريخ (${key}) في ${label} لازم يكون بصيغة yyyy-mm-dd.`)
    }
    if (row.from && row.to && row.from > row.to) return refuse(`تاريخ البداية في ${label} بعد تاريخ النهاية.`)
  }
  return refuse(`خلفية كارت الصلاة فيها حقل مش صالح من (${KIND_FIELDS.prayerCard}).`)
}

// The four rules, named. A refusal that only says «راجع الحقول» hides which one broke.
function navigationProblem(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.tabs)) return refuse('التنقل محتاج مصفوفة tabs.')
  const rows = input.tabs
  if (rows.length < 2 || rows.length > NAVIGATION_TABS.length) return refuse(`التنقل لازم يكون من 2 لـ${NAVIGATION_TABS.length} تاب.`)
  const ids = rows.map(row => typeof row === 'string' ? row : row && typeof row === 'object' ? row.id : '')
  const unknown = ids.find(id => !NAVIGATION_TABS.includes(id))
  if (unknown !== undefined) return refuse(`التنقل فيه تاب مش موجود في التطبيق (${String(unknown)}).`)
  if (new Set(ids).size !== ids.length) return refuse('التنقل فيه تاب مكرر.')
  if (!ids.includes('home')) return refuse('التنقل لازم يحتفظ بالرئيسية: تاب من غير طريق للرئيسية بيقفل التطبيق على المستخدم.')
  return refuse('التنقل مش صالح.')
}

// The tier wording may be reworded and may not be reclassified: brandTierDocument refuses a kind or tone that differs
// from the code's for that id, and this names which line was wrong so the editor can show it instead of a shrug.
function brandTiersProblem(input) {
  const refuse = error => ({ error })
  if (!input || typeof input !== 'object' || Array.isArray(input)) return refuse('صيغة أوصاف التصنيف غير صالحة.')
  const rows = input.tiers
  const entries = Array.isArray(rows) ? rows.map(row => [row && row.id, row]) : rows && typeof rows === 'object' ? Object.entries(rows) : null
  if (!entries || !entries.length) return refuse('مفيش أي وصف تصنيف في المستند.')
  for (const [id, row] of entries) {
    if (!BRAND_TIER_IDS.includes(id)) return refuse(`وصف تصنيف مش موجود في التطبيق (${String(id)}).`)
    if (!row || typeof row !== 'object') return refuse(`وصف التصنيف ${id} مش صالح.`)
    const ar = typeof row.ar === 'string' ? row.ar.trim() : '', en = typeof row.en === 'string' ? row.en.trim() : ''
    if (!ar || !en) return refuse(`وصف التصنيف ${id} محتاج نص عربي وإنجليزي.`)
    if (ar.length > 240 || en.length > 240) return refuse(`وصف التصنيف ${id} أطول من الحد.`)
    if (/[<>\u0000-\u001f]/.test(ar) || /[<>\u0000-\u001f]/.test(en)) return refuse(`وصف التصنيف ${id} فيه رموز ممنوعة.`)
    if (row.kind !== undefined || row.tone !== undefined) return refuse(`وصف التصنيف ${id} بيحاول يغيّر التصنيف نفسه، والنص بس هو اللي بيتغيّر.`)
  }
  return refuse('أوصاف التصنيف مش صالحة.')
}

// Names the first row that made a brand document unusable, so the editor can point at it instead of refusing the whole
// file with a shrug.
function brandDataProblem(kind, input) {
  const refuse = error => ({ error })
  const what = kind === 'brandAliases' ? 'قائمة المرادفات' : 'قائمة اللوجوهات'
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Array.isArray(input.rows) || !input.rows.length) return refuse(`${what} مش صالحة: مفيش صفوف.`)
  for (const [index, row] of input.rows.entries()) {
    const n = index + 1
    if (!row || typeof row !== 'object' || typeof row.brand !== 'string' || !row.brand.trim()) return refuse(`${what}: الصف ${n} من غير اسم علامة.`)
    if (kind === 'brandAliases') {
      if (!Array.isArray(row.aliases) || !row.aliases.length) return refuse(`${what}: الصف ${n} (${row.brand}) من غير مرادفات.`)
      const bad = row.aliases.find(alias => typeof alias !== 'string' || !alias.trim() || /[<>\u0000-\u001f]/.test(alias))
      if (bad !== undefined) return refuse(`${what}: الصف ${n} (${row.brand}) فيه مرادف مش صالح.`)
    } else if (!row.src && !(row.srcLight && row.srcDark) && !row.source && row.pageOnly === undefined) {
      return refuse(`${what}: الصف ${n} (${row.brand}) من غير ملف ولا مصدر.`)
    } else if (row.source !== undefined && !/^https?:\/\/[^\s<>]+$/.test(String(row.source).trim())) {
      return refuse(`${what}: الصف ${n} (${row.brand}) فيه رابط مصدر مش صالح.`)
    }
  }
  return refuse(`${what} مش صالحة.`)
}

export function publicationProblem(kind, input) {
  if (kind === 'brandReference') return brandReferenceProblem(input)
  if (kind === 'brandTiers') return brandTiersProblem(input)
  if (kind === 'brandAliases') return brandDataProblem(kind, input)
  if (kind === 'brandLogos') return brandDataProblem(kind, input)
  if (kind === 'entitlements') return entitlementsProblem(input)
  if (kind === 'productCriteria') return productCriteriaProblem(input)
  if (kind === 'profileAssets') return profileAssetsProblem(input)
  if (kind === 'cardTemplates') return cardTemplatesProblem(input)
  if (kind === 'liveControl') return liveControlProblem(input)
  if (kind === 'prayerCard') return prayerCardProblem(input)
  if (kind === 'navigation') return navigationProblem(input)
  if (kind === 'transitFares') return refuse('جدول التعريفة محتاج (table, rows[].key, fare, source, checkedAt) وكل صف بمصدر https ويوم قراءة.')
  return refuse('نوع الإعدادات مش معروف.')
}

export async function handlePublishedSettings(req,res) {
  if(req.body?.kind==='appContent')return handleAppContentPublication(req,res)
  if(req.body?.kind==='siteContent')return handleSiteContentPublication(req,res)
  const staff=await requireStaff(req,'settings')
  if(!staff.ok)return res.status(staff.status).json({error:'تحتاج صلاحية تعديل الإعدادات.'})
  const {kind,value,version,baseVersion=''}=req.body||{}
  if(!(['entitlements','liveControl','cardTemplates','productCriteria','prayerCard','profileAssets','brandReference','brandTiers','brandAliases','brandLogos','navigation'].includes(kind)||kind==='cairoBusTariff'||kind==='transitFares')|| (baseVersion&&!isSafeId(baseVersion)) || (version&&!isSafeId(version))) {
    return res.status(400).json({error:'طلب النشر غير صالح.'})
  }
  const account=getServiceAccount()
  if(!account)return res.status(503).json({error:'حفظ الإعدادات مش متاح حاليًا.', code:'settings_save_unavailable'})
  // Which step failed. The catch used to swallow the cause, so a 503 from any stage looked the same.
  let stage='token'
  try{
    const root=`projects/${account.project_id}/databases/(default)/documents`
    const base='https://firestore.googleapis.com/v1/'+root
    const token=await getGoogleAccessToken(account,['https://www.googleapis.com/auth/datastore'])
    const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
    let input=value,restoreDocument=null
    if(version){
      stage='restore'
      const published=await fetch(`${base}/settings/${kind}/versions/${version}`,{headers})
      if(!published.ok)return res.status(404).json({error:'النسخة مش موجودة.'})
      restoreDocument=await published.json()
      input=fromFsDoc(restoreDocument).value
      if(req.body.expectedRestoreValue!==undefined&&!samePublicationSnapshot(input,req.body.expectedRestoreValue))return res.status(409).json({error:'الإصدار المختار اتغير بعد المراجعة. ألغِ وحدّث السجل قبل الاسترجاع.'})
    }
    const normalized=validatePublication(kind,input)
    if(!normalized)return res.status(400).json({error:publicationProblem(kind,input)})
    stage='read'
    const current=await fetch(`${base}/settings/${kind}`,{headers})
    if(!current.ok&&current.status!==404)throw new Error('settings read '+current.status)
    const document=current.ok?await current.json():null
    if((document?fromFsDoc(document).version||'':'')!==baseVersion)return res.status(409).json({error:'فيه نسخة أحدث. حدّث الصفحة وراجعها قبل النشر.'})
    const id=randomUUID()
    const publishedAt=new Date().toISOString()
    // A brand body and the version that describes it are written in the same commit: a version pointing at a body that
    // was never written, or a body nobody can find a version for, cannot exist. The commit carries a precondition on the
    // version document as it was read, so a second publish landing in between fails instead of overwriting silently.
    let brandDataWrite=null
    if(kind==='brandAliases'||kind==='brandLogos'){
      stage='version'
      const versionRead=await fetch(`${base}/settings/brandDataVersion`,{headers})
      if(!versionRead.ok&&versionRead.status!==404)throw new Error('version read '+versionRead.status)
      const versionDocument=versionRead.ok?await versionRead.json():null
      const prior=versionDocument?(fromFsDoc(versionDocument).value||{}):{}
      const hash=brandDataHash({rows:normalized.rows})
      const next={aliases:kind==='brandAliases'?hash:(prior.aliases||''),logos:kind==='brandLogos'?hash:(prior.logos||''),version:id,publishedAt}
      brandDataWrite=partialUpdateWrite(`${root}/settings/brandDataVersion`,next,versionDocument?{updateTime:versionDocument.updateTime}:{exists:false})
    }
    // A cancelled section leaves the published document, not just the dashboard (owner, 21 Dec 2026, from Muse's review
    // of the live screen). The app reads settings/liveControl itself, so a card left here is a card on every phone no
    // matter what the dashboard draws. settings/app holds the owner's own list of cancelled tabs and is read here, at the
    // moment of publishing, rather than trusted from the client.
    let publishSource=normalized
    if(kind==='liveControl'&&Array.isArray(normalized?.cards)){
      stage='read'
      const appRead=await fetch(`${base}/settings/app`,{headers})
      if(!appRead.ok&&appRead.status!==404)throw new Error('app settings read '+appRead.status)
      const appValue=appRead.ok?(fromFsDoc(await appRead.json())||{}):{}
      const cards=liveCardsWithoutDisabled(normalized.cards,appValue.disabledTabs)
      publishSource={...normalized,cards,states:Object.fromEntries(cards.filter(row=>row.state).map(row=>[row.id,row.state]))}
    }
    const publicValue=kind==='cardTemplates'?{...publishSource,templates:publishSource.templates.filter(row=>row.published)}:kind==='profileAssets'?{...publishSource,assets:publishSource.assets.filter(row=>row.enabled)}:publishSource
    stage='commit'
    const result=await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes:[
      ...(brandDataWrite?[brandDataWrite]:[]),
      ...(restoreDocument?[{verify:restoreDocument.name,currentDocument:{updateTime:restoreDocument.updateTime}}]:[]),
      partialUpdateWrite(`${root}/settings/${kind}`,{...publicValue,version:id,publishedAt},document?{updateTime:document.updateTime}:{exists:false}),
      partialUpdateWrite(`${root}/settings/${kind}/versions/${id}`,{value:publishSource,publishedAt,by:staff.email,restoredFrom:version||''},{exists:false}),
      partialUpdateWrite(`${root}/auditLog/${id}`,{action:version?'restore_settings':'publish_settings',detail:kind,ts:publishedAt,by:staff.email},{exists:false})
    ]})})
    if(!result.ok)return res.status(409).json({error:'النشر ما اتأكدش. حدّث الصفحة وحاول تاني.'})
    return res.status(200).json({ok:true,version:id})
  }catch(e){
    const stageWord={token:'الاتصال بـ Google',restore:'قراءة النسخة',read:'قراءة الإعدادات الحالية',commit:'الكتابة'}[stage]||stage
    console.error('published_settings_failed',stage,String(e?.message||e))
    return res.status(503).json({error:`تعذر حفظ الإعدادات. (المرحلة: ${stageWord})`, code:'settings_save_failed', stage})
  }
}
