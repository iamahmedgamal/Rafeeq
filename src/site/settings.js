import { isValidHttpsUrl, isValidIsoDate } from '../utils/dataValidation.js'
import { siteTextForLang } from '../utils/siteMarketingGuard.js'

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
// The public site reads one document, settings/app, and that document also carries app-side settings a visitor has
// no business receiving. This is the whole list the landing page may use: the copy it prints, the links it offers,
// and the two switches that decide which sections exist. Anything the dashboard adds later is not forwarded by
// default — a new field reaches the site only by being named here.
export const SITE_SETTING_FIELDS = Object.freeze([
  'apkUrl', 'playStoreUrl', 'playStoreEnabled',
  'fbUrl', 'igUrl', 'ttUrl', 'ytUrl', 'threadsUrl', 'xUrl',
  'landingShowFaq', 'landingShowSupport', 'customFaqs', 'supportInstapayUrl', 'supportPaypalUrl',
  ...LANDING_COPY_KEYS, ...LANDING_COPY_KEYS.map(key => key + 'En')
])

export function siteSettingsFrom(document) {
  const source = document && typeof document === 'object' ? document : {}
  return Object.fromEntries(SITE_SETTING_FIELDS.filter(key => Object.hasOwn(source, key)).map(key => [key, source[key]]))
}

export function resolveLandingSettings(config, lang, fallbackApk) {
  const english = lang === 'en' // Ahmed 2026-12-17: full English site; stored English copy wins, Arabic copy never leaks into it
  const copy = Object.fromEntries(LANDING_COPY_KEYS
    .map(key => [key, siteTextForLang(clean(config[english ? key + 'En' : key]), lang)]))
  const customFaqs = Array.isArray(config.customFaqs) ? config.customFaqs
    .map(faq => [siteTextForLang(clean(faq?.[english ? 'qEn' : 'q']), lang), siteTextForLang(clean(faq?.[english ? 'aEn' : 'a']), lang)])
    .filter(([question, answer]) => question && answer) : []
  return {
    copy, customFaqs,
    showMockups: true,
    playStoreUrl: config.playStoreEnabled !== false && isRafeeqPlayLink(config.playStoreUrl) ? config.playStoreUrl : '',
    apkUrl: [config.apkUrl, fallbackApk].find(isValidHttpsUrl)
  }
}

