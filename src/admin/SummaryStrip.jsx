import { Badge, Card, fmtNum } from './ui'
import { ageLabel, isStale } from './summaryModel.js'

const fmt = v => (v == null ? '—' : fmtNum(v))
// Cached numbers with an honest "last updated" line. Never replaces live data; it only fills the gap when live reads are off.
// No refresh control: the server builds this snapshot on a schedule and the dashboard only reads it, so a button here
// could not re-run the aggregation and would promise an update it cannot make. The label says where the numbers come from.
export default function SummaryStrip({ summary, state }) {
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
        {items.map(([label, v]) => (
          <div key={label}><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="rf-num text-xl font-bold">{fmt(v)}</p></div>))}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>الأرقام من آخر قراءة محفوظة، آخر تحديث {ageLabel(summary)}</span>
        {stale && <Badge tone="warn">قديم</Badge>}
      </p>
    </Card>)
}
