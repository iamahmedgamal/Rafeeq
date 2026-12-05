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
  return (
    <Card className="mb-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {items.map(([label, v], i) => { const main = i === 0 || i === 3 // users and installs are the answer; the rest is context
          return <div key={label}><p className={main ? 'text-sm font-semibold text-nile dark:text-white' : 'text-xs text-slate-500 dark:text-slate-400'}>{label}</p><p className={'rf-num font-bold ' + (main ? 'text-3xl' : 'text-lg text-slate-600 dark:text-slate-300')}>{fmt(v)}</p></div> })}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>حسابات الدخول: آخر تحديث {ageLabel(summary)}</span>
        {stale && <Badge tone="warn">قديم</Badge>}
        {onRefresh && <button type="button" className="underline" onClick={onRefresh}>إعادة قراءة الملخص</button>}
      </p>
    </Card>)
}
