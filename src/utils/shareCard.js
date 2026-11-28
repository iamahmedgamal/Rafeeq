// Public share cards for WhatsApp: a service or a route, as a short text card.
//
// Rules (Ahmed, Nov 28 2026): public data only — the public title, the official
// link, the source date and a public place. Never personal data: no checklist
// notes, no saved trips, no device location, no referral codes or usernames.
// The card must stay readable as plain text inside WhatsApp, and the app's own
// link is the generic site URL, not a personal one.

import { SITE_ORIGIN } from '../site/siteOrigin.js'

// The app's own link on a share card: the canonical site, never a personal URL.
export const SHARE_SITE = `${SITE_ORIGIN}/`

const SAFE_URL = /^https:\/\/[^\s"'<>]+$/i

// Only https links leave the device in a share card.
export function publicUrl(value) {
  const url = typeof value === 'string' ? value.trim() : ''
  return SAFE_URL.test(url) ? url : ''
}

function firstUrl(...candidates) {
  for (const candidate of candidates) {
    const url = publicUrl(candidate)
    if (url) return url
  }
  return ''
}

export function cleanLine(value, max = 140) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (!text) return ''
  if (text.length <= max) return text
  return text.slice(0, Math.max(1, max - 1)).trimEnd() + '…'
}

function priceLine(price) {
  const text = cleanLine(price, 24)
  if (!text) return ''
  if (!/[0-9]/.test(text)) return text
  return /ج/.test(text) ? text : `${text} ج`
}

export function buildServiceShareCard(service = {}) {
  const name = cleanLine(service?.name, 90)
  if (!name) return ''
  const extra = Array.isArray(service?.extraSources) ? service.extraSources.map(source => source?.url) : []
  const link = firstUrl(service?.link, service?.sourceUrl, ...extra)
  const source = cleanLine(service?.source, 120)
  const date = cleanLine(service?.checkedAt || service?.legacyVerifiedAt || service?.sourceDate, 40)
  const place = cleanLine(service?.office, 120)
  const lines = [`*${name}* — دليل الخدمات في رفيق`]
  if (source) lines.push(`الجهة: ${source}`)
  if (link) lines.push(`الرابط الرسمي: ${link}`)
  if (date) lines.push(`آخر مراجعة: ${date}`)
  if (place) lines.push(`المكان: ${place}`)
  lines.push(`التفاصيل والأوراق المطلوبة في تطبيق رفيق: ${SHARE_SITE}`)
  return lines.join('\n')
}

export function buildRouteShareCard(route = {}) {
  const title = cleanLine(route?.title, 90)
  const from = cleanLine(route?.from, 60)
  const to = cleanLine(route?.to, 60)
  if (!title && !(from && to)) return ''
  const heading = title || `${from} ← ${to}`
  const lines = [`*${heading}* — مسار في رفيق`]
  if (from) lines.push(`من: ${from}`)
  if (to) lines.push(`إلى: ${to}`)
  const line = cleanLine(route?.line, 60)
  if (line) lines.push(`الخط: ${line}`)
  const price = priceLine(route?.price)
  if (price) lines.push(`الأجرة: ${price}`)
  const sourceLabel = cleanLine(route?.sourceLabel, 90)
  const sourceUrl = firstUrl(route?.sourceUrl)
  const source = [sourceLabel, sourceUrl].filter(Boolean).join(' — ')
  if (source) lines.push(`المصدر: ${source}`)
  const date = cleanLine(route?.date, 40)
  if (date) lines.push(`آخر مراجعة: ${date}`)
  lines.push(`التفاصيل في تطبيق رفيق: ${SHARE_SITE}`)
  return lines.join('\n')
}

export function whatsappShareUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(String(text || ''))}`
}

// Native share sheet on the Android app (WhatsApp is the first target there),
// WhatsApp web link in the browser. Empty cards are never shared.
export async function shareTextCard(text, title = 'رفيق') {
  if (!text) return false
  try {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    if (cap?.isNativePlatform?.()) {
      const { Share } = await import('@capacitor/share')
      await Share.share({ title, text })
      return true
    }
  } catch {}
  try {
    window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer')
    return true
  } catch {
    return false
  }
}
