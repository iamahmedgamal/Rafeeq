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

// The store listing this app owns. src/utils/releases.js holds the canonical URL for the app; this is the same
// package id, and the test beside this file fails if the two drift apart. A store button must open that listing
// and nothing else: another app's page, a lookalike host or a marketing page would each render as a Google Play
// button that opens somewhere else, so anything that is not this listing reduces to nothing and the page falls
// back to the «soon» line it shows before the listing exists.
const PLAY_LISTING_ID = 'eg.rafeeq.app'
export const isPlayListing = value => {
  try {
    const url = new URL(String(value ?? '').trim())
    return url.protocol === 'https:' && url.hostname === 'play.google.com' &&
      url.pathname === '/store/apps/details' && url.searchParams.get('id') === PLAY_LISTING_ID
  } catch { return false }
}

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
    playStoreUrl: config.playStoreEnabled !== false && isPlayListing(config.playStoreUrl) ? String(config.playStoreUrl).trim() : '',
    apkUrl: [config.apkUrl, fallbackApk].find(isValidHttpsUrl)
  }
}
