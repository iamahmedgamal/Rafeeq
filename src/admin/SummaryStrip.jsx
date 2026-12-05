import { Badge, Card, fmtNum } from './ui'
import { ageLabel, isStale } from './summaryModel.js'

const fmt = v => (v == null ? '—' : fmtNum(v))
// Cached numbers with an honest "last updated" line. Never replaces live data; it only fills the gap when live reads are off.
export default function SummaryStrip({ summary, state, onRefresh }) {
  if (!summary) {
    return (
      <Card className="mb-4"><p role="status" className="text-sm text-slate-500 dark:text-slate-400">
        {state === 'loading' ? 'جاري تحميل الملخص…' : 'الملخص المحفوظ لسه مش متاح. الأرقام هتظهر بعد أول تحديث مجدول.'}
      </p></Card>)
  }
  const stale = isStale(summary), s = summary
  return (
    <Card className="mb-4">
      <p className="text-xs text-slate-500 dark:text-slate-400">حسابات من الإطلاق</p>
      <p className="rf-num text-3xl font-bold">{fmt(s.usersTotal)}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        منهم {fmt(s.usersAnonymous)} بدون مزوّد دخول و{fmt(s.usersGoogle)} بحساب Google{s.usersAllTime != null && <> · من أول يوم: {fmt(s.usersAllTime)} حساب</>}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 dark:border-night-line">
        {[['التثبيتات', s.installs], ['الأحداث', s.eventsTotal]].map(([label, v]) => (
          <div key={label}><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="rf-num text-base font-bold">{fmt(v)}</p></div>))}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>حسابات الدخول: آخر تحديث {ageLabel(summary)}. الأرقام محفوظة، مش قراءة جديدة.</span>
        {stale && <Badge tone="warn">قديم</Badge>}
        {onRefresh && <button type="button" className="underline" onClick={onRefresh}>إعادة قراءة الملخص المحفوظ</button>}
      </p>
    </Card>)
}
