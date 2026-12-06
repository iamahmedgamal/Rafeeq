import { Badge, Card, fmtNum } from './ui'
import { ageLabel, isStale } from './summaryModel.js'

const fmt = v => (v == null ? '—' : fmtNum(v))
// The server counts these on open, it does not read a saved copy. When it cannot count, it answers with the stored
// summary and says so, and this strip labels that honestly instead of presenting it as current.
export default function SummaryStrip({ summary, state }) {
  if (!summary) {
    return (
      <Card className="mb-4"><p role="status" className="text-sm text-slate-500 dark:text-slate-400">
        {state === 'loading' ? 'جاري تحميل الملخص…' : 'الملخص لسه مش متاح. الأرقام هتظهر مع أول قراءة ناجحة.'}
      </p></Card>)
  }
  const s = summary, live = s.live === true
  const items = [
    ['كل المستخدمين', 'سجلات قاعدة البيانات', s.usersTotal],
    ['حساب Google', '', s.usersGoogle],
    ['زوار بدون حساب', '', s.usersAnonymous],
    ['بريد وكلمة سر', '', s.usersPassword],
    ['مش محدد', 'سجلات قديمة قبل ما يتسجل نوع الحساب', s.usersUnsplit],
    ['التثبيتات', '', s.installs],
    ['الأحداث', '', s.eventsTotal],
  ]
  return (
    <Card className="mb-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map(([label, foot, v]) => (
          <div key={label}>
            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
            <p className="rf-num text-xl font-bold">{fmt(v)}</p>
            {foot && <p className="text-[11px] leading-5 text-slate-400 dark:text-slate-500">{foot}</p>}
          </div>))}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>{live ? 'الأرقام محسوبة دلوقتي من قاعدة البيانات، آخر تحديث ' + ageLabel(summary) : 'أرقام محفوظة من قراءة سابقة، آخر تحديث ' + ageLabel(summary)}</span>
        {!live && isStale(summary) && <Badge tone="warn">قديم</Badge>}
      </p>
    </Card>)
}
