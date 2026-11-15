import { AlertCircle, Inbox, Loader2 } from 'lucide-react'

const TONE_CLS = {
  emerald: 'bg-mint/60 text-navy dark:bg-emerald/20 dark:text-mint',
  gold: 'bg-gold/15 text-gold dark:bg-gold/20 dark:text-gold',
  coral: 'bg-coral/15 text-coral dark:bg-coral/20 dark:text-coral',
  neutral: 'bg-softgray text-ink dark:bg-[#1E4D54] dark:text-softgray'
}

export function StatusBadge({ label, tone = 'neutral' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TONE_CLS[tone] || TONE_CLS.neutral}`}>
      {label}
    </span>
  )
}

export function LoadingState({ text = 'جاري التحميل...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-softgray bg-white p-8 text-center shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <Loader2 size={22} className="animate-spin text-emerald" />
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">{text}</p>
    </div>
  )
}

export function EmptyState({ title = 'لا توجد بيانات حالياً', description = '', action = null }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-softgray bg-white p-6 text-center shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <Inbox size={24} className="text-emerald" />
      <p className="text-sm font-bold text-ink dark:text-softgray">{title}</p>
      {description && <p className="max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ title = 'تعذر إتمام الطلب', description = '', onRetry = null }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-coral/40 bg-white p-6 text-center shadow-sm dark:border-coral/30 dark:bg-[#103238]">
      <AlertCircle size={24} className="text-coral" />
      <p className="text-sm font-bold text-ink dark:text-softgray">{title}</p>
      {description && <p className="max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{description}</p>}
      {onRetry && (
        <button onClick={onRetry} className="mt-1 rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">
          إعادة المحاولة
        </button>
      )}
    </div>
  )
}
