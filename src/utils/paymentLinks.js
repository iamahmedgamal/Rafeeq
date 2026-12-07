import { INSTAPAY, PAYPAL } from '../config'

// One place decides where a Pro payment goes. The dashboard saves these into settings/pricing; the app's subscribe
// card and the dashboard's approval screen both resolve them here, so neither keeps its own copy of a link.
export const STALE_INSTAPAY = 'instapay.me/rafeeq'

export function instapayUrlFor(pricing) {
  const raw = String(pricing?.instapayHandle || '').trim()
  if (!raw || raw === STALE_INSTAPAY) return INSTAPAY
  return raw.startsWith('http') ? raw : `https://${raw}`
}

export function paypalUrlFor(pricing) {
  const raw = String(pricing?.paypalUrl || '').trim()
  return raw || PAYPAL
}

export function paymentDestination(method, pricing) {
  return String(method || '').startsWith('PayPal') ? paypalUrlFor(pricing) : instapayUrlFor(pricing)
}
