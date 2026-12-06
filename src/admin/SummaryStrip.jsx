import { Badge, Card, fmtNum } from './ui'
import { accountSplit, ageLabel, isStale, nullState, readCount, readLine, windowLine } from './summaryModel.js'

const fmt = v => fmtNum(v)
// Two populations, two rows. People and app activity are counted over different things, so one row holding users,
// installs and events invites subtracting one from another. Each number carries the line that says what it counts.
const GROUPS = [
  {
    title: 'الناس',
    items: [
      ['usersTotal', 'سجلات الحساب', accountSplit],
      ['usersGoogle', 'حساب Google', ''],
      ['usersAnonymous', 'زوار بدون حساب', ''],
      ['usersPassword', 'بريد وكلمة سر', ''],
      ['usersUnsplit', 'مش محدد', 'سجلات قديمة قبل ما يتسجل نوع الحساب'],
    ],
  },
  {
    title: 'التطبيق والنشاط',
    items: [
      ['installs', 'التثبيتات', 'أحداث تثبيت منذ 02/12'],
      ['eventsTotal', 'الأحداث', 'أحداث منذ 02/12'],
    ],
  },
]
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
  // A key the server could not count says why, instead of leaving a dash the reader has to interpret. The wording
  // lives in summaryModel, so a cause the server sends with detail still reads the same on every screen.
  const whyOf = key => (s.reason && s.reason[key]) || ''
  const counts = readCount(GROUPS.flatMap(group => group.items.map(([key]) => s[key])))
  return (
    <Card className="mb-4">
      <div className="space-y-3">
        {GROUPS.map(group => (
          <div key={group.title}>
            <p className="mb-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500">{group.title}</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {group.items.map(([key, label, foot]) => {
                const state = nullState(s[key], whyOf(key))
                return (
                  <div key={key}>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                    {state
                      ? <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{state.text}</p>
                      : <p className="rf-num text-xl font-bold">{fmt(s[key])}</p>}
                    {state && <p className={'text-[11px] leading-5 ' + (state.warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-400 dark:text-slate-500')}>{state.line}</p>}
                    {foot && <p className="text-[11px] leading-5 text-slate-400 dark:text-slate-500">{typeof foot === 'function' ? foot(s) : foot}</p>}
                  </div>)
              })}
            </div>
          </div>))}
      </div>
      <p className="mt-3 text-[11px] leading-5 text-slate-400 dark:text-slate-500">{windowLine(s)}</p>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        {counts.complete && <span>{live ? 'آخر تحديث ' + ageLabel(summary) : 'أرقام محفوظة من قراءة سابقة، آخر تحديث ' + ageLabel(summary)}</span>}
        {!live && isStale(summary) && <Badge tone="warn">قديم</Badge>}
        {!counts.complete && <span>{readLine(counts)}</span>}
      </p>
    </Card>)
}
