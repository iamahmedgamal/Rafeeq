// Google Play subscription verification. Free: Android Publisher API v3, a few calls per Play subscriber per day.
import { createHash } from 'node:crypto'

export const PLAY_PACKAGE = 'eg.rafeeq.app'
export const PLAY_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
export const DEFAULT_PLAY_PRODUCTS = Object.freeze(['rafeeq_pro_monthly', 'rafeeq_pro_yearly'])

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
// subscriptionsv2 response -> entitlement. Pro only while Google says ACTIVE, or grace period, with a future expiry.
export function entitlementFromSubscriptionV2(data, allowed, nowMs = Date.now()) {
  const state = String(data?.subscriptionState || '')
  const item = (data?.lineItems || []).find(i => allowed.includes(i.productId))
  if (!item) return { ok: false, reason: 'product_not_allowed' }
  const expiresMs = Date.parse(item.expiryTime || '')
  if (!Number.isFinite(expiresMs)) return { ok: false, reason: 'no_expiry' }
  const live = state === 'SUBSCRIPTION_STATE_ACTIVE' || state === 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' || (state === 'SUBSCRIPTION_STATE_CANCELED' && expiresMs > nowMs)
  if (!live || expiresMs <= nowMs) return { ok: false, reason: 'not_active', state }
  return {
    ok: true, state, productId: item.productId, expiresAt: new Date(expiresMs).toISOString(),
    startsAt: data.startTime || '', needsAck: data.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING',
    test: Boolean(data.testPurchase)
  }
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

