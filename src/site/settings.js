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

// Ahmed 2026-12-17: no prices and no paid tier on the public site; the visitor
// discovers it inside the app. Nothing here resolves plan prices any more.
export function resolveLandingSettings(config, lang, fallbackApk) {
  const english = lang === 'en' // Ahmed 2026-12-17: full English site; stored English copy wins, Arabic copy never leaks into it
  const copy = Object.fromEntries(LANDING_COPY_KEYS
    .map(key => [key, clean(config[english ? key + 'En' : key])]))
  const customFaqs = Array.isArray(config.customFaqs) ? config.customFaqs
    .map(faq => [clean(faq?.[english ? 'qEn' : 'q']), clean(faq?.[english ? 'aEn' : 'a'])])
    .filter(([question, answer]) => question && answer) : []
  return {
    copy, customFaqs,
    showMockups: true,
    playStoreUrl: config.playStoreEnabled !== false && isRafeeqPlayLink(config.playStoreUrl) ? config.playStoreUrl : '',
    apkUrl: [config.apkUrl, fallbackApk].find(isValidHttpsUrl)
  }
}

