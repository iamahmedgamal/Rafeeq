// Pro is bought only through Google Play Billing, inside the Android app.
// The plugin is loaded lazily and injected in tests. Nothing here runs on the web build.
import { apiUrl } from './apiBase.js'

export const PLAY_PLAN_IDS = Object.freeze({ monthly: 'rafeeq_pro_monthly', quarterly: 'rafeeq_pro_quarterly', yearly: 'rafeeq_pro_yearly' })
export const PLAY_PLAN_BASE_IDS = Object.freeze({ monthly: 'monthly', quarterly: 'quarterly', yearly: 'yearly' })
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'
const TOKEN_KEY = 'rfq_play_token'
const CHECK_KEY = 'rfq_play_checked'
const DAY_MS = 86400000

export function isAndroidApp(cap = globalThis.window?.Capacitor) {
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android')
}
export function playProductIds(remote) {
  const m = String(remote?.monthly || '').trim() || PLAY_PLAN_IDS.monthly
  const q = String(remote?.quarterly || '').trim() || PLAY_PLAN_IDS.quarterly
  const y = String(remote?.yearly || '').trim() || PLAY_PLAN_IDS.yearly
  return { monthly: m, quarterly: q, yearly: y }
}
async function loadPlugin(injected) {
  if (injected) return injected
  const mod = await import('@capgo/native-purchases')
  return mod.NativePurchases
}
export async function loadPlayPlans(ids = PLAY_PLAN_IDS, plugin) {
  const p = await loadPlugin(plugin)
  const sup = await p.isBillingSupported()
  if (!sup?.isBillingSupported) return []
  const planIds = ['monthly', 'quarterly', 'yearly']
  const { products } = await p.getProducts({ productIdentifiers: planIds.map(id => ids[id]), productType: 'subs' })
  return planIds.map(id => {
    // Capgo 6.x reports the Play product id as `planIdentifier` and the base plan as `identifier`.
    const product = (products || []).find(x => x.planIdentifier === ids[id] && x.identifier === PLAY_PLAN_BASE_IDS[id])
    return product ? { id, productId: product.planIdentifier, priceString: product.priceString, title: product.title } : null
  }).filter(Boolean)
}
export async function verifyWithServer(purchaseToken, getIdToken, fetchImpl = fetch, claim = {}) {
  const idToken = await getIdToken()
  const res = await fetchImpl(apiUrl('/api/promo'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ action: 'play_verify', purchaseToken, ...(claim.productId ? { productId: claim.productId } : {}) })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'تعذر تفعيل الاشتراك'), { status: res.status })
  // A 200 is the transport's answer, not the activation's. The server answers ok:true together with
  // the expiry it actually wrote; anything else is a failure even when the status says 200, because
  // the screen would otherwise tell him his subscription is active while nothing was activated.
  if (data?.ok !== true) throw new Error(data?.error || 'التفعيل ما اتأكدش من السيرفر. جرّب تاني.')
  if (!Number.isFinite(Date.parse(String(data?.expiresAt || '')))) throw new Error('التفعيل ما اتأكدش من السيرفر (مفيش تاريخ صلاحية). جرّب «استعادة الاشتراك» بعد شوية.')
  return data
}
export async function buyPlayPlan(productId, { getIdToken, plugin, store = globalThis.localStorage, fetchImpl } = {}) {
  const p = await loadPlugin(plugin)
  // The Android plugin rejects a subscription purchase without planIdentifier and looks the product up by it.
  const tx = await p.purchaseProduct({ productIdentifier: productId, planIdentifier: productId, productType: 'subs' })
  const token = String(tx?.transactionId || '')
  if (!token) throw new Error('جوجل بلاي ما رجّعش بيانات الشراء')
  store?.setItem(TOKEN_KEY, token)
  const out = await verifyWithServer(token, getIdToken, fetchImpl, { productId })
  store?.setItem(CHECK_KEY, String(Date.now()))
  return out
}
// At most one verification call per day, and only for accounts that bought through Play on this device.
export function shouldRecheckPlay(store = globalThis.localStorage, nowMs = Date.now()) {
  if (!store?.getItem(TOKEN_KEY)) return false
  return nowMs - Number(store.getItem(CHECK_KEY) || 0) >= DAY_MS
}
export async function recheckPlaySubscription({ getIdToken, store = globalThis.localStorage, fetchImpl, nowMs = Date.now() } = {}) {
  if (!shouldRecheckPlay(store, nowMs)) return null
  store.setItem(CHECK_KEY, String(nowMs))
  try { return await verifyWithServer(store.getItem(TOKEN_KEY), getIdToken, fetchImpl) } catch { return null }
}
// "Restore purchases" for a reinstall or a new phone. On Android the plugin's restorePurchases() returns no purchase data
// (it only acknowledges pending purchases), so the token comes from this device when it is known. Pro itself lives on the
// signed-in account, so signing in to the same account on a new phone already shows it; null means nothing to re-verify here.
export async function restorePlayPurchase({ getIdToken, plugin, store = globalThis.localStorage, fetchImpl } = {}) {
  let token = ''
  try {
    const p = await loadPlugin(plugin)
    const res = await p.restorePurchases()
    const txs = res?.customerInfo?.nonSubscriptionTransactions || []
    token = String(txs[txs.length - 1]?.transactionId || '')
  } catch { /* fall back to the token already stored on this device */ }
  if (!token) token = String(store?.getItem(TOKEN_KEY) || '')
  if (!token) return null
  store?.setItem(TOKEN_KEY, token)
  return verifyWithServer(token, getIdToken, fetchImpl)
}
