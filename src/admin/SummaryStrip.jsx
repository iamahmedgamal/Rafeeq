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
  const items = [['كل المستخدمين', s.usersTotal], ['سجّلوا بحساب Google', s.usersGoogle], ['زوار بدون حساب', s.usersAnonymous], ['التثبيتات', s.installs], ['الأحداث', s.eventsTotal]]
  const records = [['سجلات المستخدمين', s.recordsTotal], ['كل السجلات النشطة (آخر 30 يوم)', s.recordsActive30], ['نشطين آخر 30 يوم (مسجلين من الإطلاق)', s.recordsLaunchActive30]]
  return (
    <Card className="mb-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {items.map(([label, v]) => (
          <div key={label}><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="rf-num text-xl font-bold">{fmt(v)}</p></div>))}
      </div>
      <div className="mt-3 border-t border-line pt-3 dark:border-night-line">
        <p className="mb-2 text-xs font-bold text-slate-500 dark:text-slate-400">سجلات التطبيق، مش حسابات دخول</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {records.map(([label, v]) => (
            <div key={label}><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="rf-num text-xl font-bold">{fmt(v)}</p></div>))}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>حسابات الدخول: آخر تحديث {ageLabel(summary)}</span>
        {s.recordsAsOf != null && Math.abs(s.recordsAsOf - s.asOf) > 60000 && <span>سجلات التطبيق: آخر تحديث {ageLabel({ asOf: s.recordsAsOf })}</span>}
        {stale && <Badge tone="warn">قديم</Badge>}
        {onRefresh && <button type="button" className="underline" onClick={onRefresh}>إعادة قراءة الملخص</button>}
      </p>
    </Card>)
}
