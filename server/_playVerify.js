// Google Play subscription verification. Free: Android Publisher API v3, a few calls per Play subscriber per day.
import { createHash } from 'node:crypto'

export const PLAY_PACKAGE = 'eg.rafeeq.app'
export const PLAY_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
export const DEFAULT_PLAY_PRODUCTS = Object.freeze(['rafeeq_pro_monthly', 'rafeeq_pro_quarterly', 'rafeeq_pro_yearly'])
export const SUPERSEDED_STATE = 'SUBSCRIPTION_STATE_SUPERSEDED'

export function playTokenId(token) {
  return createHash('sha256').update(String(token || '')).digest('hex')
}
export function cleanPlayToken(token) {
  const t = String(token || '').trim()
  return t.length >= 20 && t.length <= 2000 && /^[A-Za-z0-9._-]+$/.test(t) ? t : ''
}
export function allowedPlayProducts(env = process.env) {
  const raw = String(env.PLAY_PRO_PRODUCTS || '').split(',').map(s => s.trim()).filter(Boolean)
  return raw.length ? raw : [...DEFAULT_PLAY_PRODUCTS]
}
// A subscription in the middle of an upgrade carries two line items: the plan running out and the plan that
// replaces it. The term that counts is the latest expiry among the products we sell, not whichever item
// Google happens to list first - reading the first one handed a just-upgraded yearly subscriber the few days
// left on the old plan, and the order of the two items is not something we can rely on.
export function bestPlayLineItem(data, allowed) {
  const items = (Array.isArray(data?.lineItems) ? data.lineItems : [])
    .filter(item => item && allowed.includes(item.productId) && Number.isFinite(Date.parse(item.expiryTime || '')))
  if (!items.length) return null
  return items.reduce((best, item) => (Date.parse(item.expiryTime) > Date.parse(best.expiryTime) ? item : best))
}
// The Rafeeq account the purchase was made for, when the app passed one at purchase time. Google echoes it
// back on every verify, so a token bought on one account is refused on another before it is ever bound here.
export function purchaseAccountId(data) {
  return String(data?.externalAccountIdentifiers?.obfuscatedExternalAccountId || '')
}
// subscriptionsv2 response -> entitlement. Pro only while Google says ACTIVE, or grace period, with a future expiry.
export function entitlementFromSubscriptionV2(data, allowed, nowMs = Date.now()) {
  const state = String(data?.subscriptionState || '')
  const item = bestPlayLineItem(data, allowed)
  if (!item) return { ok: false, reason: 'product_not_allowed', state }
  const expiresMs = Date.parse(item.expiryTime || '')
  if (!Number.isFinite(expiresMs)) return { ok: false, reason: 'no_expiry', state }
  const live = state === 'SUBSCRIPTION_STATE_ACTIVE' || state === 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' || (state === 'SUBSCRIPTION_STATE_CANCELED' && expiresMs > nowMs)
  if (!live || expiresMs <= nowMs) return { ok: false, reason: 'not_active', state }
  return {
    ok: true, state, productId: item.productId, expiresAt: new Date(expiresMs).toISOString(),
    startsAt: data.startTime || '', needsAck: data.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING',
    test: Boolean(data.testPurchase),
    linkedToken: String(data.linkedPurchaseToken || ''),
    accountId: purchaseAccountId(data)
  }
}
// A token Google has replaced (upgrade, downgrade, resubscribe) answers SUBSCRIPTION_STATE_SUPERSEDED. That is
// not a refund: the replacement token carries the live term. Reading it as "not active" revoked Pro from a
// subscriber who had just upgraded, so the retry records the replacement instead of pulling the term.
export function isSupersededPurchase(data, ent) {
  return String(data?.subscriptionState || ent?.state || '') === SUPERSEDED_STATE
}
// Pro also comes from a receipt (InstaPay/PayPal). When that term runs longer than the Play purchase, the Play
// grant must not erase it and a Play refund must not take it away, so the longer term is carried in the
// subscription document and put back if the Play term is pulled. A later verify finds the document already
// saying google_play, so the term it carried is what it carries forward: reading only the document's own expiry
// there would drop the receipt term on the second daily check and leave it unprotected from a refund.
export function carriedTerm(current, playExpiresAt, nowMs = Date.now()) {
  if (!current || current.tier !== 'pro' || current.status !== 'active') return null
  const play = Date.parse(playExpiresAt || '')
  const fromPlay = String(current.source || '') === 'google_play'
  const cur = Date.parse(String((fromPlay ? current.carriedOverExpiresAt : current.expiresAt) || ''))
  const source = fromPlay ? String(current.carriedOverSource || '') : String(current.source || 'carried_over')
  if (!Number.isFinite(cur) || cur <= nowMs) return null
  if (Number.isFinite(play) && cur <= play) return null
  return { expiresAt: new Date(cur).toISOString(), source }
}
// An extension the owner grants has to survive the next refund. A Play subscription keeps the receipt term it carried
// in `carriedOverExpiresAt`, and termAfterRevoke falls back to it when the Play purchase is refunded: an extension that
// only moved `expiresAt` was silently dropped by that fallback (money path review, item 5, 24 Dec 2026). The carried
// term moves with the extension when it is still running, and becomes the extended term when there is nothing to carry.
export function extendedCarriedTerm(cur, extendedExpiresAt, addDays, nowMs = Date.now()) {
  const days = Number(addDays) || 0
  const extended = Date.parse(String(extendedExpiresAt || ''))
  const carried = Date.parse(String(cur?.carriedOverExpiresAt || ''))
  if (Number.isFinite(carried) && carried > nowMs) {
    return {
      carriedOverExpiresAt: new Date(carried + days * 86400000).toISOString(),
      carriedOverSource: String(cur?.carriedOverSource || 'carried_over')
    }
  }
  if (!Number.isFinite(extended)) return null
  return { carriedOverExpiresAt: new Date(extended).toISOString(), carriedOverSource: 'admin_extend' }
}

// The term a refunded Play purchase leaves behind: the carried receipt term while it still runs, nothing otherwise.
export function termAfterRevoke(sub, nowMs = Date.now()) {
  const carried = Date.parse(sub?.carriedOverExpiresAt || '')
  if (Number.isFinite(carried) && carried > nowMs) {
    return { tier: 'pro', status: 'active', expiresAt: new Date(carried).toISOString(), source: String(sub.carriedOverSource || 'carried_over') }
  }
  return { tier: 'free', status: 'refunded', expiresAt: new Date(nowMs).toISOString(), source: 'google_play' }
}
export async function fetchPlaySubscription(token, accessToken, fetchImpl = fetch, pkg = PLAY_PACKAGE) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`
  const r = await fetchImpl(url, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!r.ok) return { error: r.status }
  return { data: await r.json() }
}
export async function acknowledgePlaySubscription(productId, token, accessToken, fetchImpl = fetch, pkg = PLAY_PACKAGE) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}:acknowledge`
  const r = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: '{}' })
  return r.ok
}
// An existing active Pro (for example granted through InstaPay) is never shortened by a Play purchase.
export function mergedExpiry(playExpiresAt, current, nowMs = Date.now()) {
  const cur = current?.tier === 'pro' && current.status === 'active' ? Date.parse(current.expiresAt) : 0
  return cur > nowMs && cur > Date.parse(playExpiresAt) ? new Date(cur).toISOString() : playExpiresAt
}
