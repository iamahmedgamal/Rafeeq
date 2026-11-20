import { getProPlans } from '../utils/planPricing.js'
import { isValidHttpsUrl } from '../utils/dataValidation.js'

export const LANDING_COPY_KEYS = ['landingTitle', 'landingSubtitle', 'landingCta', 'landingNotice', 'landingBadge']

const clean = text => typeof text === 'string' ? text.trim() : ''

export function resolveLandingSettings(config, pricing, lang, fallbackApk) {
  const english = lang === 'en'
  const copy = Object.fromEntries(LANDING_COPY_KEYS
    .map(key => [key, clean(config[english ? key + 'En' : key])]))
  const customFaqs = Array.isArray(config.customFaqs) ? config.customFaqs
    .map(faq => [clean(faq?.[english ? 'qEn' : 'q']), clean(faq?.[english ? 'aEn' : 'a'])])
    .filter(([question, answer]) => question && answer) : []
  const [monthly, , yearly] = getProPlans(pricing || { monthlyEgp: config.proPriceMonthly, yearlyEgp: config.proPriceYearly })
  return {
    copy, customFaqs, monthly, yearly,
    showMockups: config.landingShowMockups !== false,
    playStoreUrl: config.playStoreEnabled !== false && isValidHttpsUrl(config.playStoreUrl) ? config.playStoreUrl : '',
    apkUrl: [config.apkUrl, fallbackApk].find(isValidHttpsUrl)
  }
}
