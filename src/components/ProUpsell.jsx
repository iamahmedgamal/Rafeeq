import { pt } from '../utils/proTravelI18n.js'
import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import { Crown, Lock, X } from 'lucide-react'
import { useSubscription } from '../utils/pro'
import { useModal } from '../utils/useModal'
import { proBenefits } from '../utils/proCopy'

// Pro upsell is on in every build. The store build buys through Google Play Billing and the direct APK through the
// manual methods; the upsell only names the feature and hands the person to the plans card, which knows which of the
// two payment paths this build carries. (Ahmed, 19 Dec 2026: the store build showed a bare price list with no reason
// to buy it.)
export const PRO_UPSELL_ENABLED = true
const UPSELL_EVENT = 'rafeeq:pro-upsell'
const OPEN_SUB_EVENT = 'rafeeq:open-subscription'
let pendingOpen = false

export function openProUpsell() {
  if (!PRO_UPSELL_ENABLED || typeof window === 'undefined') return false
  window.dispatchEvent(new Event(UPSELL_EVENT))
  return true
}
// Every locked control goes through here: it names the thing the person just tapped, then opens the same
// subscription dialog, so the answer is always «‹this› is Pro» and the way to buy is one tap away.
export function openProLocked(label) {
  if (!PRO_UPSELL_ENABLED || typeof window === 'undefined') return false
  // The label rides on the event itself: the dialog is opened by whichever locked control was tapped, and two
  // taps in a row must each name their own feature instead of inheriting the first one's name.
  window.dispatchEvent(new CustomEvent(UPSELL_EVENT, { detail: { label: String(label || '').trim() } }))
  return true
}
export function requestOpenSubscription() {
  if (!PRO_UPSELL_ENABLED || typeof window === 'undefined') return false
  pendingOpen = true
  window.dispatchEvent(new Event(OPEN_SUB_EVENT))
  return true
}
export function consumeOpenSubscription() {
  const was = pendingOpen
  pendingOpen = false
  return was
}
export const OPEN_SUBSCRIPTION_EVENT = OPEN_SUB_EVENT

export function ProLockIcon({ size = 12 }) {
  if (!PRO_UPSELL_ENABLED) return null
  return <Lock size={size} aria-label={pt('رفيق Pro')} className="shrink-0 text-brass" />
}

// Mounted once in App. Opens when a locked Pro item is tapped.
export function ProUpsellHost({ policy, goToAccount, lang = 'ar' }) {
  const en = lang === 'en'
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('')
  const { isPro } = useSubscription()
  useEffect(() => {
    if (!PRO_UPSELL_ENABLED) return undefined
    const show = event => { setLabel(event?.detail?.label || ''); setOpen(true) }
    window.addEventListener(UPSELL_EVENT, show)
    const goSub = () => { setOpen(false); goToAccount?.() }
    window.addEventListener(OPEN_SUB_EVENT, goSub)
    return () => { window.removeEventListener(UPSELL_EVENT, show); window.removeEventListener(OPEN_SUB_EVENT, goSub) }
  }, [goToAccount])
  // The sheet had no Escape and no focus trap: the keyboard stayed on the page behind it and the only way out was the
  // pointer. It uses the app's own modal contract now (23 Dec 2026).
  const panel = useModal(PRO_UPSELL_ENABLED && open && !isPro, () => setOpen(false))
  if (!PRO_UPSELL_ENABLED || !open || isPro) return null
  return createPortal(<div role="dialog" aria-modal="true" aria-labelledby="pro-upsell-title" className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={() => setOpen(false)}>
    <div ref={panel} tabIndex={-1} className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-4 text-sm shadow-xl dark:bg-night-2" onClick={event => event.stopPropagation()}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="pro-upsell-title" className="inline-flex items-center gap-1.5 text-base font-extrabold text-nile dark:text-white"><Crown size={18} className="text-brass" />{en ? 'Rafeeq Pro' : 'رفيق Pro'}</h2>
        <button type="button" aria-label={en ? 'Close' : 'إغلاق'} onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full"><X size={16} /></button>
      </div>
      {label&&<p data-pro-locked={label} className="rounded-xl bg-brass/15 px-2.5 py-1.5 text-xs font-extrabold text-nile dark:text-brass">{en ? `«${label}» is Pro` : `«${label}» ضمن رفيق Pro`}</p>}
      <p className="text-xs font-bold">{en ? 'This feature is part of Rafeeq Pro. Subscribe and it opens:' : 'الميزة دي ضمن رفيق Pro. اشترك وهتفتح:'}</p>
      <ul className="space-y-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{proBenefits(policy, lang).map(line => <li key={line}>• {line}</li>)}</ul>
      <button type="button" onClick={() => requestOpenSubscription()} className="rf-grad-btn min-h-11 w-full rounded-xl py-2.5 text-xs font-bold">{en ? 'See the plans and subscribe' : 'شوف الباقات واشترك'}</button>
      <button type="button" onClick={() => setOpen(false)} className="min-h-11 w-full rounded-xl bg-paper py-2 text-xs font-bold text-slate-600 dark:bg-night dark:text-slate-300">{en ? 'Not now' : 'مش دلوقتي'}</button>
    </div>
  </div>, document.body)
}

// Top-of-account banner for Free users.
export function ProBanner({ lang = 'ar' }) {
  const en = lang === 'en'
  const { isPro, loading } = useSubscription()
  if (!PRO_UPSELL_ENABLED || loading || isPro) return null
  return <button type="button" onClick={() => requestOpenSubscription()} className="flex w-full items-center gap-3 rounded-3xl border border-brass/40 bg-gradient-to-l from-brass/15 to-transparent p-3 text-start dark:border-brass/30">
    <Crown size={22} className="shrink-0 text-brass" />
    <span className="min-w-0 flex-1"><span className="block text-xs font-extrabold text-nile dark:text-white">{en ? 'Rafeeq Pro' : 'رفيق Pro'}</span><span className="block text-xs text-slate-600 dark:text-slate-300">{en ? 'Bigger vault, exclusive themes and more. See the plans.' : 'خزنة أكبر وثيمات حصرية ومزايا أكتر. شوف الباقات.'}</span></span>
  </button>
}
