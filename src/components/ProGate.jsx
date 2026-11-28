import { Lock } from 'lucide-react'
import { useSubscription } from '../utils/pro'
import { LoadingState } from './ui/StateViews'
import SubscriptionCard from './SubscriptionCard'

export default function ProGate({ title = 'ميزة رفيق برو', description = '', children }) {
  const { isPro, loading } = useSubscription()

  if (loading) return <LoadingState text="جاري التحقق من حالة الاشتراك..." />
  if (isPro) return children

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-gold/40 bg-white p-5 text-center shadow-sm dark:border-gold/30 dark:bg-night-2">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold">
          <Lock size={22} />
        </div>
        <h2 className="text-base font-bold text-ink dark:text-softgray">{title} — متاحة لباقة Pro</h2>
        {description && <p className="mx-auto mt-1 max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">{description}</p>}
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          بياناتك المحلية المحفوظة سابقاً آمنة ولن تُحذف، وستظهر فور تفعيل اشتراك Pro.
        </p>
      </div>
      <SubscriptionCard />
    </div>
  )
}
