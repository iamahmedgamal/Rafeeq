// Android Play owns pricing and checkout; the server owns Pro.
import { apiUrl } from './apiBase.js'

export const PLAY_PLAN_IDS = Object.freeze({ monthly: 'rafeeq_pro_monthly', quarterly: 'rafeeq_pro_quarterly', yearly: 'rafeeq_pro_yearly' })
const BASE_PLANS = Object.freeze({ monthly: ['monthly', 'P1M'], quarterly: ['quarterly', 'P3M'], yearly: ['yearly', 'P1Y'] })
const CHECK_KEY = 'rfq_play_server_checked:'
const DAY_MS = 86400000
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'

export function isAndroidApp(cap = globalThis.window?.Capacitor) {
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android')
}
export function playProductIds(remote) {
  return Object.fromEntries(Object.entries(PLAY_PLAN_IDS).map(([id, fallback]) => [id, String(remote?.[id] || '').trim() || fallback]))
}
async function loadPlugin(injected) {
  if (injected) return injected
  const mod = await import('@capgo/native-purchases')
  const p = mod.NativePurchases
  // Never let a web-only/OTA update call restore on the old bridge: it acknowledges before verification.
  if (!(await p.getPluginVersion()).serverOwnedPlay) throw new Error('حدّث رفيق من جوجل بلاي عشان تفتح الاشتراك.')
  return p
}
export async function loadPlayPlans(ids = PLAY_PLAN_IDS, plugin, { quarterlyEnabled = false } = {}) {
  const p = await loadPlugin(plugin)
  const keys = Object.keys(BASE_PLANS).filter(id => id !== 'quarterly' || quarterlyEnabled)
  const { products } = await p.getProducts({ productIdentifiers: keys.map(id => ids[id]), productType: 'subs' })
  return keys.flatMap(id => {
    const [basePlanId, period] = BASE_PLANS[id]
    const offers = (products || []).filter(o => o.identifier === ids[id] && o.planIdentifier === basePlanId && o.billingPeriod === period && o.offerToken && o.priceString)
    if (offers.length !== 1) return []
    const offer = offers[0]
    return [{ id, productId: offer.identifier, basePlanId, offerToken: offer.offerToken, priceString: offer.priceString, title: offer.title }]
  })
}

function requireAccount(account) {
  if (!account?.uid || account.uid.length > 64 || account.isAnonymous || !account.email || !account.emailVerified) {
    throw Object.assign(new Error('سجّل الدخول بحساب جوجل الأول.'), { code: 'login_required' })
  }
  return account
}

export async function verifyWithServer(purchaseToken, getIdToken, fetchImpl = fetch, claim = {}) {
  const idToken = await getIdToken()
  if (!idToken) throw new Error('سجّل الدخول بحساب جوجل الأول.')
  const res = await fetchImpl(apiUrl('/api/promo'), {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ action: 'play_verify', purchaseToken, ...(claim.productId ? { productId: claim.productId } : {}) })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'تعذر تفعيل الاشتراك'), { status: res.status })
  if (data?.ok !== true) throw new Error(data?.error || 'التفعيل ما اتأكدش من السيرفر. جرّب تاني.')
  if (!Number.isFinite(Date.parse(String(data?.expiresAt || '')))) throw new Error('التفعيل ما اتأكدش من السيرفر (مفيش تاريخ صلاحية). جرّب «استعادة الاشتراك» بعد شوية.')
  return data
}

export async function buyPlayPlan(plan, { getAccount, plugin, store = globalThis.localStorage, fetchImpl } = {}) {
  const account = requireAccount(getAccount())
  if (BASE_PLANS[plan?.id]?.[0] !== plan?.basePlanId || !plan?.offerToken || !plan?.priceString || !plan?.productId) {
    throw new Error('الباقة دي مش متاحة من جوجل بلاي دلوقتي.')
  }
  const p = await loadPlugin(plugin)
  if (requireAccount(getAccount()).uid !== account.uid) throw new Error('حساب رفيق اتغيّر. افتح الباقات تاني.')
  const tx = await p.purchaseProduct({ productIdentifier: plan.productId, planIdentifier: plan.basePlanId, offerToken: plan.offerToken, priceString: plan.priceString, accountId: account.uid, productType: 'subs' })
  if (tx?.pending) return { pending: true }
  if (!tx?.transactionId) throw new Error('جوجل بلاي ما رجّعش بيانات الشراء')
  if (requireAccount(getAccount()).uid !== account.uid) throw new Error('حساب رفيق اتغيّر. سجّل بالحساب اللي اشتريت منه واسترجع الاشتراك.')
  const out = await verifyWithServer(tx.transactionId, () => account.getIdToken(), fetchImpl, { productId: plan.productId })
  try { store?.setItem(CHECK_KEY + account.uid, String(Date.now())) } catch { /* optional throttle */ }
  return out
}

// A live Play lookup returns tokens, never Pro. Do not reuse a token cached by a different Rafeeq account.
export async function restorePlayPurchase({ getAccount, plugin, fetchImpl, ids = PLAY_PLAN_IDS, automatic = false } = {}) {
  const account = requireAccount(getAccount())
  const p = await loadPlugin(plugin)
  const { purchases } = await p.restorePurchases()
  const allowed = new Set([...Object.values(PLAY_PLAN_IDS), ...Object.values(ids)])
  const eligible = (purchases || []).filter(row => row.transactionId && row.productIds?.some(id => allowed.has(id)) && (!automatic || row.accountId === account.uid))
  if (!eligible.length) return null
  let verified = null, lastError = null
  for (const row of eligible.filter(row => !row.pending)) {
    if (requireAccount(getAccount()).uid !== account.uid) throw new Error('حساب رفيق اتغيّر. جرّب الاسترجاع تاني.')
    try {
      const result = await verifyWithServer(row.transactionId, () => account.getIdToken(), fetchImpl)
      if (!verified || Date.parse(result.expiresAt) > Date.parse(verified.expiresAt)) verified = result
    } catch (error) { lastError = error }
  }
  if (verified) return verified
  if (lastError) throw lastError
  return { pending: true }
}

export async function recheckPlaySubscription({ getAccount, plugin, store = globalThis.localStorage, fetchImpl, nowMs = Date.now() } = {}) {
  // Query Play at most once daily per signed-in account. Only a returned token reaches the server.
  try {
    const { uid } = requireAccount(getAccount())
    if (nowMs - Number(store?.getItem(CHECK_KEY + uid) || 0) < DAY_MS) return null
    store?.setItem(CHECK_KEY + uid, String(nowMs))
    return await restorePlayPurchase({ getAccount, plugin, fetchImpl, automatic: true })
  } catch { return null }
}
