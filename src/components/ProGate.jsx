import { Lock } from 'lucide-react'
import { useSubscription } from '../utils/pro'
import { LoadingState } from './ui/StateViews'
import SubscriptionCard from './SubscriptionCard'
import { pt } from '../utils/proTravelI18n.js'

// playSettings is the published app settings the Pro card needs to know whether a Play listing exists at all. It is
// passed straight through: a gate that renders the card without it would show a store button that can never open, even
// after the listing is published (23 Dec 2026).
export default function ProGate({ title = pt('ميزة رفيق Pro'), description = '', children, playSettings = null }) {
  const { isPro, loading } = useSubscription()

  if (loading) return <LoadingState text={pt('جاري التحقق من حالة الاشتراك...')} />
  if (isPro) return children

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-gold/40 bg-white p-5 text-center shadow-sm dark:border-gold/30 dark:bg-night-2">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold">
          <Lock size={22} />
        </div>
        <h2 className="text-base font-bold text-ink dark:text-softgray">{pt('{title} — متاحة لباقة Pro', { title: pt(title) })}</h2>
        {description && <p className="mx-auto mt-1 max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">{description}</p>}
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {pt('بياناتك المحلية المحفوظة سابقاً آمنة ولن تُحذف، وستظهر فور تفعيل اشتراك Pro.')}
        </p>
      </div>
      <SubscriptionCard playSettings={playSettings} />
    </div>
  )
}
