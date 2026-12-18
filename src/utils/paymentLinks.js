import { INSTAPAY, PAYPAL } from '../config.js'

// One place decides where a Pro payment goes. The dashboard saves these into settings/pricing and the API
// projects the two destinations to settings/supportLinks for public support buttons; the app's subscribe
// card, the website support buttons and the dashboard's approval screen all resolve them here, so neither keeps
// its own copy of a link. A stored value is only honoured when it is an HTTPS link on the payment service's own
// host; anything else (http, another site, a javascript: URL) falls back to the configured destination instead
// of being handed to a user as a payment button.
export const STALE_INSTAPAY = 'instapay.me/rafeeq'
// Ahmed 2026-12-15: Pro payment links ARE the support links (same InstaPay, same PayPal).
export const PRO_PAYMENT_LINKS_ARE_SUPPORT_LINKS = true

function httpsOnHosts(raw, hosts) {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && hosts.includes(url.hostname) ? url.href : ''
  } catch { return '' }
}

export function instapayUrlFor(pricing) {
  const raw = String(pricing?.instapayHandle || '').trim()
  if (!raw || raw === STALE_INSTAPAY) return INSTAPAY
  const candidate = raw.startsWith('http') ? raw : `https://${raw}`
  return httpsOnHosts(candidate, ['ipn.eg', 'instapay.eg', 'www.instapay.eg']) || INSTAPAY
}

export function paypalUrlFor(pricing) {
  const raw = String(pricing?.paypalUrl || '').trim()
  if (!raw) return PAYPAL
  return httpsOnHosts(raw, ['paypal.me', 'www.paypal.me', 'paypal.com', 'www.paypal.com']) || PAYPAL
}

export function paymentDestination(method, pricing) {
  return String(method || '').startsWith('PayPal') ? paypalUrlFor(pricing) : instapayUrlFor(pricing)
}
