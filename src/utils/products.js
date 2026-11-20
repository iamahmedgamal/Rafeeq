import { isValidHttpsUrl } from './dataValidation.js'

const arabicDigits = '٠١٢٣٤٥٦٧٨٩'
const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
export const PRODUCT_CLASSIFICATIONS = ['listed', 'reviewed', 'unknown']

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

const field = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const sourceOf = row => field(row?.source, 500)
function reviewedDate(value, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return ''
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getTime() <= now ? value : ''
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
    name:field(item?.name, 100), source:sourceOf(item)
  })) : []
  if (alternatives.some(item => !item.name || !isValidHttpsUrl(item.source))) return null
  return {
    name, nameEn, source, verifiedAt, gtin, classification, brand, parent, origin, manufacture, ownership,
    ...(classification === 'unknown' ? { campaign:'', reason:'', campaignSource:'' } : { campaign, reason, campaignSource }),
    alternatives
  }
}

export const PRODUCT_SEARCH_MAX = 80

export function productSearchText(value) {
  return String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').toLowerCase().trim().replace(/\s+/g, ' ').replace(/(^| )ال(?=[\p{Script=Arabic}]{3})/gu,'$1')
}

export function productSearchKeys(product) {
  const keys = new Set()
  for (const value of [product.name, product.nameEn, product.brand, product.parent]) {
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
  return (criteria?.version||'')===(row.criteriaVersion||'') ?
    (PRODUCT_CLASSIFICATIONS.includes(row.classification)?row.classification:'unknown') : 'unknown'
}
