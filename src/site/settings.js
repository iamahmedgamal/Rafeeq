import { getProPlans } from '../utils/planPricing.js'
import { isValidHttpsUrl, isValidIsoDate } from '../utils/dataValidation.js'

export function verifiedGuideFees(service) {
  return (Array.isArray(service?.fees) ? service.fees : []).filter(fee =>
    fee?.verified === true && isValidHttpsUrl(fee.sourceUrl) && isValidIsoDate(fee.sourceDate) &&
    ((typeof fee.price === 'number' && Number.isFinite(fee.price) && fee.price >= 0) ||
      (typeof fee.price === 'string' && fee.price.trim().length > 0 && fee.price.length <= 120)))
}

export const LANDING_COPY_KEYS = ['landingTitle', 'landingSubtitle', 'landingCta', 'landingNotice', 'landingBadge']

const clean = text => typeof text === 'string' ? text.trim() : ''

export function isRafeeqPlayLink(value) {
  if (!isValidHttpsUrl(value)) return false
  const url = new URL(value)
  return url.origin === 'https://play.google.com' && url.pathname === '/store/apps/details' &&
    url.searchParams.getAll('id').length === 1 && url.searchParams.get('id') === 'eg.rafeeq.app'
}

export function resolveLandingSettings(config, pricing, lang, fallbackApk) {
  const english = false // Ahmed 2026-12-15: Arabic only; stored English copy is ignored
  const copy = Object.fromEntries(LANDING_COPY_KEYS
    .map(key => [key, clean(config[english ? key + 'En' : key])]))
  const customFaqs = Array.isArray(config.customFaqs) ? config.customFaqs
    .map(faq => [clean(faq?.[english ? 'qEn' : 'q']), clean(faq?.[english ? 'aEn' : 'a'])])
    .filter(([question, answer]) => question && answer) : []
  const [monthly, , yearly] = getProPlans(pricing || { monthlyEgp: config.proPriceMonthly, quarterlyEgp: config.proPriceQuarterly, yearlyEgp: config.proPriceYearly })
  return {
    copy, customFaqs, monthly, yearly,
    showMockups: true,
    playStoreUrl: config.playStoreEnabled !== false && isRafeeqPlayLink(config.playStoreUrl) ? config.playStoreUrl : '',
    apkUrl: [config.apkUrl, fallbackApk].find(isValidHttpsUrl)
  }
}

