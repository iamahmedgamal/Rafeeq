import { CATEGORY_ALTERNATIVES } from '../data/categoryAlternatives.js'
import { PRODUCT_BRAND_FROM_SOURCE as productBrandFromSource } from '../data/productBrandFromSource.js'
import { brandAliasesFor, canonicalBrandKey, ambiguousAliases, normalizeBrandAlias } from '../data/brandAliases.js'
import { brandCardPresentation, findBrandReference } from './brandPresentation.js'
import { isValidHttpsUrl } from './dataValidation.js'

const arabicDigits = '٠١٢٣٤٥٦٧٨٩'
const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
export function isValidProductImage(value) {
  if (typeof value !== 'string' || !value.trim()) return false
  const v = value.trim()
  if (isValidHttpsUrl(v) && v.length <= 500) return true
  return v.length <= 160000 && /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v)
}

export const PRODUCT_CLASSIFICATIONS = ['listed', 'reviewed', 'unknown']
export const PRODUCT_CATEGORIES = Object.freeze({
  drinks:['مشروبات','Drinks'], food:['أغذية','Food'], restaurants:['مطاعم','Restaurants'],
  personal:['عناية شخصية','Personal care'], cleaning:['منظفات','Cleaning'], home:['مستلزمات البيت','Household'], other:['أخرى','Other']
})

export function productBarcode(value) {
  const code = String(value || '').trim().replace(/[٠-٩]/g, char => arabicDigits.indexOf(char)).replace(/[۰-۹]/g, char => persianDigits.indexOf(char))
  if (!/^([0-9]{8}|[0-9]{12,14})$/.test(code)) return ''
  const digits = [...code].map(Number)
  const check = digits.pop()
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 ? 1 : 3), 0)
  return (10 - sum % 10) % 10 === check ? code.padStart(14, '0') : ''
}

export function codeFromScan(value) {
  return productBarcode(value) || productBarcode(String(value || '').match(/^https:\/\/id\.gs1\.org\/01\/([0-9]{14})(?:[/?#]|$)/)?.[1])
}

export function codeFromBarcodeDetection({rawValue,format}) {
  if(format!=='upc_e')return codeFromScan(rawValue)
  if(!/^[01]\d{7}$/.test(rawValue))return ''
  const [ns,a,b,c,d,e,f,check]=rawValue
  if(f<='2')return productBarcode(ns+a+b+f+'0000'+c+d+e+check)
  if(f==='3')return productBarcode(ns+a+b+c+'00000'+d+e+check)
  if(f==='4')return productBarcode(ns+a+b+c+d+'00000'+e+check)
  return productBarcode(ns+a+b+c+d+e+'0000'+f+check)
}

const field = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const sourceOf = row => field(row?.source, 500)
function reviewedDate(value, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return ''
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getTime() <= now ? value : ''
}

// Why the preview refuses a record. normalizeProduct answers null for six different reasons and the screen printed
// one generic sentence for all of them, so a first-time admin was told to «review the name, source, date and barcode»
// without being told which of them was the one missing (19 Dec 2026, fresh-admin walkthrough). The rules here are the
// same ones normalizeProduct applies, in the same order; the labels are the ones the form prints.
export function productBlockers(raw, now = Date.now()) {
  const out = []
  const name = field(raw?.name, 100), nameEn = field(raw?.nameEn, 100)
  if (!name && !nameEn) out.push('الاسم (عربي أو إنجليزي)')
  if (!isValidHttpsUrl(sourceOf(raw))) out.push('رابط المصدر (https)')
  if (!reviewedDate(raw?.verifiedAt, now)) out.push('تاريخ التحقق (يوم مش في المستقبل)')
  if (!PRODUCT_CLASSIFICATIONS.includes(raw?.classification)) out.push('التصنيف')
  if (raw?.gtin && !productBarcode(raw.gtin)) out.push('الباركود (أرقام صحيحة)')
  if (PRODUCT_CLASSIFICATIONS.includes(raw?.classification) && raw.classification !== 'unknown') {
    if (!field(raw?.campaign, 140)) out.push('الحملة')
    if (!isValidHttpsUrl(sourceOf({ source: raw?.campaignSource }))) out.push('رابط مصدر الحملة (https)')
    if (!field(raw?.reason, 360)) out.push('سبب التصنيف')
  }
  const alternatives = Array.isArray(raw?.alternatives) ? raw.alternatives : []
  if (alternatives.some(item => !field(item?.name, 100) || !isValidHttpsUrl(sourceOf(item)))) out.push('البدائل (كل بديل له اسم ورابط https)')
  if (raw?.category && !Object.hasOwn(PRODUCT_CATEGORIES, raw.category)) out.push('الفئة')
  return out
}

export function normalizeProduct(raw, now = Date.now()) {
  const name = field(raw?.name, 100)
  const nameEn = field(raw?.nameEn, 100)
  const source = sourceOf(raw)
  const verifiedAt = reviewedDate(raw?.verifiedAt, now)
  const classification = raw?.classification
  const gtin = productBarcode(raw?.gtin)
  if ((!name && !nameEn) || !isValidHttpsUrl(source) || !verifiedAt || !PRODUCT_CLASSIFICATIONS.includes(classification) || (raw.gtin && !gtin)) return null

  const brand = field(raw.brand, 90)
  const parent = field(raw.parent, 90)
  const origin = field(raw.origin, 60)
  const manufacture = field(raw.manufacture, 60)
  const ownership = field(raw.ownership, 60)
  const campaign = field(raw.campaign, 140)
  const reason = field(raw.reason, 360)
  const campaignSource = sourceOf({ source: raw.campaignSource })
  if (classification !== 'unknown' && (!campaign || !isValidHttpsUrl(campaignSource) || !reason)) return null

  const alternatives = Array.isArray(raw.alternatives) ? raw.alternatives.slice(0, 5).map(item => ({
    name:field(item?.name, 100), source:sourceOf(item),
    ...(field(item?.reason,180)?{reason:field(item.reason,180)}:{})
  })) : []
  if (alternatives.some(item => !item.name || !isValidHttpsUrl(item.source))) return null
  const category=raw.category||''
  if(category&&!Object.hasOwn(PRODUCT_CATEGORIES,category))return null
  const aliases=Array.isArray(raw.aliases)?[...new Set(raw.aliases.slice(0,6).map(value=>field(value,60)).filter(Boolean))]:[]
  const imageUrl=isValidProductImage(raw?.imageUrl)?raw.imageUrl.trim():''
  return {
    name, nameEn, source, verifiedAt, gtin, classification, brand, parent, origin, manufacture, ownership,
    ...(classification === 'unknown' ? { campaign:'', reason:'', campaignSource:'' } : { campaign, reason, campaignSource }),
    alternatives,...(category?{category}:{}),...(aliases.length?{aliases}:{}),...(imageUrl?{imageUrl}:{})
  }
}

export const PRODUCT_SEARCH_MAX = 80

// A leading «ال» is not part of a name, so the search text drops it - «الكادبوري» has to find
// Cadbury. But dropping it blindly hands one brand's name to another: «البركة» is Al Baraka Bank,
// and the stripped «بركة» is Baraka water. So the strip is guarded by the shipped table: it
// happens only when the bare form is unclaimed, or claimed by the same brand, and never when the
// bare form is a key two brands already share.
const LEADING_AL = /(^| )ال(?=[\p{Script=Arabic}]{3})/u
const AMBIGUOUS_ALIAS_KEYS = new Set(ambiguousAliases())
const stripLeadingAl = text => text.replace(/(^| )ال(?=[\p{Script=Arabic}]{3})/gu, '$1')

export function productSearchText(value) {
  const base = String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').toLowerCase().trim().replace(/\s+/g, ' ')
  if (!LEADING_AL.test(base)) return base
  const stripped = stripLeadingAl(base)
  if (stripped === base) return base
  const fullKey = normalizeBrandAlias(base), bareKey = normalizeBrandAlias(stripped)
  const full = canonicalBrandKey(base), bare = canonicalBrandKey(stripped)
  const fullOwned = full !== fullKey, bareOwned = bare !== bareKey
  if (bareOwned && AMBIGUOUS_ALIAS_KEYS.has(bare)) return base
  if (fullOwned && bareOwned && full !== bare) return base
  return stripped
}

export function productSearchKeys(product) {
  const keys = new Set()
  const brandAliases = brandAliasesFor(productSearchText(product.brand))
  for (const value of [product.name, product.nameEn, product.brand, product.parent,...(Array.isArray(product.aliases)?product.aliases.slice(0,6):[]),...brandAliases]) {
    const words = productSearchText(value).slice(0,100).split(' ')
    for (let start = 0; start < words.length; start++) {
      const phrase = words.slice(start).join(' ').slice(0, PRODUCT_SEARCH_MAX)
      for (let size = 2; size <= phrase.length; size++) {
        if (phrase[size - 1] !== ' ') keys.add(phrase.slice(0, size))
      }
    }
  }
  return [...keys]
}

const browseFields=['category','origin','company','campaign','classification','alternatives']
const browseEntry=(key,value)=>key==='classification'?value:productSearchText(value).slice(0,90)
export const productBrowseKey=filters=>JSON.stringify(browseFields.map(key=>[key,browseEntry(key,filters[key])]).filter(([,value])=>value))

export function productBrowseKeys(product) {
  const common={category:product.category,origin:product.origin,campaign:product.campaign,
    alternatives:product.alternatives?.length?'yes':'',
    classification:`${product.criteriaVersion||'_'}:${product.classification||'unknown'}`}
  const keys=new Set()
  for(const company of new Set([product.parent,product.brand,''])){
    const facets={...common,company}
    const present=browseFields.filter(key=>facets[key])
    for(let mask=1;mask<(1<<present.length);mask++){
      keys.add(productBrowseKey(Object.fromEntries(present.filter((_,i)=>mask&(1<<i)).map(key=>[key,facets[key]]))))
    }
  }
  return [...keys]
}

export const PRODUCT_REVIEW_DIMENSIONS = {
  origin:'بلد المنشأ', nationality:'جنسية الشركة', ownership:'الملكية',
  campaign:'الحملات المعلنة', relationships:'العلاقات الموثقة'
}

export function productCriteria(value) {
  const required=value?.required
  if (!Array.isArray(required) || !required.includes('campaign') ||
      required.some(key=>!Object.hasOwn(PRODUCT_REVIEW_DIMENSIONS,key))) return null
  return {required:[...new Set(required)],version:typeof value.version==='string'?value.version:''}
}

export function productEvidence(raw, required, now=Date.now()) {
  const evidence={}
  for(const key of required){
    const input=raw?.[key]
    const reason=field(input?.reason,360)
    const source=field(input?.source,500)
    const date=reviewedDate(input?.date,now)
    if(!reason||!date||!isValidHttpsUrl(source))return null
    evidence[key]={reason,source,date}
  }
  return evidence
}

export function currentProductClassification(row, criteria) {
  const reference=findBrandReference(row.brand||'')
  if(reference?.tier==='rafeeq-verified-family-policy')return 'listed'
  // A row that carries its corpus verdict shows that verdict. The corpus is the one place a verdict lives;
  // the product card does not form a second opinion of its own.
  const corpusVerdict=typeof row.verdict==='string'?row.verdict.trim().toLowerCase():''
  if(corpusVerdict==='yes')return 'listed'
  if(corpusVerdict==='no')return 'reviewed'
  return (criteria?.version||'')===(row.criteriaVersion||'') ?
    (PRODUCT_CLASSIFICATIONS.includes(row.classification)?row.classification:'unknown') : 'unknown'
}

// Some catalogue rows carry no brand at all, while the company's own site names the line. Those rows are
// listed in src/data/productBrandFromSource.js with the company page it was read from and the day, one
// row per barcode and never a guess: a product missing from that file keeps saying it has no record. The
// verdict itself, its source and its date come from the brand reference row this name resolves to.
export function sourcedBrandName(gtin) {
  const code = String(gtin || '').replace(/^0+/, '')
  if (!code) return ''
  const hit = productBrandFromSource.find(row => row.gtin === code)
  return hit ? hit.brand : ''
}

// A product row can carry no current verdict of its own - nothing ruled yet, or an older review the
// app already calls «مراجعة قديمة» - while the maker's row carries a current, sourced one. The sheet has
// to say what that row says, and say whose verdict it is, instead of printing nothing about the maker.
// Nothing is inferred from the number here: the brand is the one the record already prints, or the one a
// company source named for this barcode.
export function productBrandFallback(row, criteria) {
  if (!row) return null
  if (currentProductClassification(row, criteria) === 'listed') return null
  const brand = findBrandReference(row.brand || sourcedBrandName(row.gtin) || '')
  if (!brand) return null
  const card = brandCardPresentation(brand)
  return card && card.tone !== 'unknown' && !card.needsReview ? brand : null
}

// A second name line earns its place only by saying something the first one does not. A record that
// repeats the same name in another field (an English field carrying the Arabic name too) would print the
// same words twice at the top of the card; here it prints just the part that is new, and nothing when
// nothing is new. Legitimate names that repeat a word (Taw Taw, agar agar) are the record's own words and
// are left alone - only the second line is trimmed against the first.
export function nameLineExtras(primary, secondary) {
  const norm = value => String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const words = String(secondary || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  const seen = new Set(norm(primary).split(' ').filter(Boolean))
  const extras = words.filter(word => !seen.has(norm(word)))
  if (extras.length === words.length) return String(secondary).trim()
  return extras.join(' ')
}

// The number a person can match to the pack. A GTIN-14 carries a packaging indicator in front, so a
// 14-digit code that starts with 0 is the 13-digit EAN on the label; printing the padding makes the
// number on screen disagree with the number in their hand.
export const displayBarcode = code => String(code || '').replace(/^0(?=\d{13}$)/, '')

export function gs1CountryHint(gtin) {
  const code = productBarcode(gtin)
  if (!code) return null
  const ean = code.startsWith('0') ? code.slice(1) : code
  const p3 = ean.slice(0, 3)
  const p2 = Number(ean.slice(0, 2))
  if (p3 === '622') return { code: '622', ar: 'مصر (GS1 622)', en: 'Egypt (GS1 622)' }
  if (p3 === '628') return { code: '628', ar: 'السعودية (GS1 628)', en: 'Saudi Arabia (GS1 628)' }
  if (p3 === '629') return { code: '629', ar: 'الإمارات (GS1 629)', en: 'UAE (GS1 629)' }
  if (p3 === '729') return { code: '729', ar: 'مسجّل بإسرائيل (GS1 729)', en: 'Israel prefix (GS1 729)' }
  if (p2 >= 0 && p2 <= 13) return { code: ean.slice(0, 2), ar: 'أمريكا / كندا', en: 'USA / Canada' }
  if (p2 >= 30 && p2 <= 37) return { code: ean.slice(0, 2), ar: 'فرنسا', en: 'France' }
  if (p2 >= 40 && p2 <= 44) return { code: ean.slice(0, 2), ar: 'ألمانيا', en: 'Germany' }
  if (p2 === 50) return { code: '50', ar: 'المملكة المتحدة', en: 'United Kingdom' }
  if (p2 === 54) return { code: '54', ar: 'بلجيكا / لوكسمبورج', en: 'Belgium / Luxembourg' }
  if (p2 === 76) return { code: '76', ar: 'سويسرا', en: 'Switzerland' }
  if (p2 === 87) return { code: '87', ar: 'هولندا', en: 'Netherlands' }
  return null
}

// Product-specific alternatives first; otherwise a short sourced list for the same category.
export function alternativesFor(row) {
  if (row?.alternatives?.length) return { items: row.alternatives, categoryLevel: false }
  const own = String(row?.brand || '').toLowerCase()
  const items = (CATEGORY_ALTERNATIVES[String(row?.category || '').toLowerCase()] || []).filter(a => a.name.toLowerCase() !== own)
  return { items, categoryLevel: items.length > 0 }
}
