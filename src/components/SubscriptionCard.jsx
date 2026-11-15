import { useState } from 'react'
import { Crown, CheckCircle2, Clock, AlertTriangle, Ticket } from 'lucide-react'
import { redeemPromoCode, useSubscription } from '../utils/pro'

const fmtDate = iso => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}

export default function SubscriptionCard() {
  const { isPro, tier, daysRemaining, isExpiringSoon, startsAt, expiresAt, packageName, loading } = useSubscription()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const handleRedeem = async e => {
    e.preventDefault()
    if (!code.trim() || busy) return
    setBusy(true)
    setMsg({ type: '', text: '' })
    try {
      const r = await redeemPromoCode(code)
      setCode('')
      setMsg({ type: 'ok', text: `تم تفعيل باقة ${r.packageName || 'Pro'} بنجاح حتى ${fmtDate(r.expiresAt)}` })
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'تعذر تفعيل الكود' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-3xl border border-softgray bg-white p-5 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crown size={18} className={isPro ? 'text-gold' : 'text-slate-400'} />
          <h3 className="font-bold text-ink dark:text-softgray">اشتراك رفيق Pro</h3>
        </div>
        <span className={'rounded-full px-3 py-0.5 text-xs font-bold ' + (isPro ? 'bg-mint/60 text-navy dark:bg-emerald/20 dark:text-mint' : 'bg-softgray text-ink dark:bg-[#1E4D54] dark:text-softgray')}>
          {loading ? 'جاري التحقق...' : isPro ? packageName : tier === 'expired' ? 'منتهي' : 'الباقة المجانية'}
        </span>
      </div>

      <div className="mb-3 rounded-2xl bg-[#F7F8F4] p-3 text-[11px] leading-6 text-slate-600 dark:bg-[#0B2529] dark:text-slate-300">
        <p className="font-bold text-[#123F46] dark:text-white">مزايا رفيق Pro (تُفعّل بالبرومو كود):</p>
        <p>• شارة «رفيق برو» + إطار ذهبي و4 أفاتارات حصرية وتعديل منشوراتك في المجتمع.</p>
        <p>• الأسرة المشتركة بين الزوجين + تعدد ملفات الأطفال + خزنة مستندات مفتوحة.</p>
      </div>
      {isPro ? (
        <div className="mb-4 space-y-1.5 rounded-2xl border border-softgray bg-cream p-3.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
          <div className="flex justify-between">
            <span className="text-slate-500">تاريخ البداية</span>
            <span className="font-bold">{fmtDate(startsAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">تاريخ الانتهاء</span>
            <span className="font-bold">{fmtDate(expiresAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">المدة المتبقية</span>
            <span className="inline-flex items-center gap-1 font-bold text-emerald">
              <Clock size={13} /> {daysRemaining} يوم
            </span>
          </div>
          {isExpiringSoon && (
            <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-gold/15 p-2 text-[11px] font-bold text-gold">
              <AlertTriangle size={14} /> اشتراكك قرب ينتهي خلال {daysRemaining} أيام.
            </p>
          )}
        </div>
      ) : (
        <p className="mb-4 text-xs leading-6 text-slate-600 dark:text-slate-300">
          باقة Pro بتفتحلك: نظام الأسرة المشترك (الزوج/الزوجة، سجل الجرعات ومنع التكرار، الإشعارات المتبادلة) والخزنة المحمية لمستنداتك.
        </p>
      )}

      <form onSubmit={handleRedeem} className="space-y-2">
        <label className="block text-xs font-bold text-ink dark:text-softgray">تفعيل كود برومو</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Ticket size={15} className="absolute right-3 top-3 text-slate-400" />
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="مثال: RAFEEQ-PRO-30"
              dir="ltr"
              className="w-full rounded-xl border border-softgray bg-cream py-2.5 pl-3 pr-9 text-xs font-bold uppercase outline-none focus:border-emerald dark:border-[#1E4D54] dark:bg-[#0B2529]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || code.trim().length < 4}
            className="shrink-0 rounded-xl bg-[#168B78] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? 'جاري التفعيل...' : 'تفعيل'}
          </button>
        </div>
        {msg.text && (
          <p className={'flex items-center gap-1.5 text-xs font-semibold ' + (msg.type === 'ok' ? 'text-emerald' : 'text-coral')}>
            {msg.type === 'ok' && <CheckCircle2 size={14} />}
            {msg.text}
          </p>
        )}
      </form>
    </div>
  )
}
