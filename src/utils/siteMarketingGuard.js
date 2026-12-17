// Ahmed 2026-12-17: no prices and no paid tier anywhere on the public site —
// the visitor downloads first and discovers the paid tier inside the app.
// Built-in site copy already honours that; this guard is for live dashboard
// content (landing copy, custom FAQs, feature cards, banner, section labels),
// which could otherwise put a plan price or a Pro pitch back on the site
// without a build. Legal disclosure pages (privacy/terms) are hand-written
// static HTML and never pass through here.
//
// The patterns target plan marketing, not ordinary site copy: government
// fees, transit fares and "price updates" sentences stay allowed, while a
// currency amount, a subscription pitch or the paid tier's name does not.
const ARABIC_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿ]/
const PAID_TIER = /\bpro\b|بريميوم|\bpremium\b|رفيق\s*برو|(?<![؀-ۿ])برو(?![؀-ۿ])/i
const PLAN_PITCH = /باقات|باقة\s*(الاشتراك|شهرية|سنوية)|خطط\s*(الاشتراك|مدفوعة)|اشتراك\s*(مدفوع|شهري|سنوي|ربع)|(?:خطة|ميزات|مزايا|نسخة)\s+مدفوع\S*|paid\s+(plan|tier|subscription|features)|subscription\s+plans?/i
const CURRENCY_AMOUNT = /(?:\d[\d.,]*|[٠-٩][٠-٩.,]*)\s*(?:جنيه|ج\.?\s?م\.?|egp|دولار|usd|\$|€)|(?:جنيه|egp|usd|\$|€)\s*(?:\d|[٠-٩])/i
const SUBSCRIPTION_PRICE = /(?:اشتراك|subscription)[^.!؟\n]{0,60}(?:\d|[٠-٩])|(?:\d|[٠-٩])[^.!؟\n]{0,60}(?:اشتراك|subscription)/i
const RECURRING_PRICE = /(?:\d[\d.,]*|[٠-٩][٠-٩.,]*)\s*(?:في\s+الشهر|في\s+السنة|شهريًا|شهريا|سنويًا|سنويا|per\s+month|per\s+year|\/\s*(?:month|year|mo|yr)\b)/i

const FEE_CONTEXT = /(رسوم|رسم|تكلفة|تكاليف|مصاريف|غرامة|fees?\b|cost|charge)/i
const GOV_FEE = text => FEE_CONTEXT.test(text) && !PLAN_PITCH.test(text) && !PAID_TIER.test(text)

export function isSiteMarketingSafe(value) {
  if (typeof value !== 'string') return true
  // Muse 17 Dec: a government or service fee is information, not marketing, so it passes. The paid tier and a plan
  // pitch are refused before the fee test runs, and the exception needs a fee word in the same sentence.
  if (PAID_TIER.test(value) || PLAN_PITCH.test(value)) return false
  if (GOV_FEE(value)) return true
  return !(CURRENCY_AMOUNT.test(value) || SUBSCRIPTION_PRICE.test(value) || RECURRING_PRICE.test(value))
}

// One dashboard string as the site may show it: '' when it is marketing the
// site must not carry, and '' in English when the stored English field
// actually holds Arabic (the built-in English text is the fallback, never
// the Arabic twin).
export function siteTextForLang(value, lang) {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (!text || !isSiteMarketingSafe(text)) return ''
  if (lang === 'en' && ARABIC_SCRIPT.test(text)) return ''
  return text
}
