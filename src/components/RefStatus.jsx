import { useEffect, useState } from 'react'
import { arDateTime } from '../utils/dateFormat.js'
import { getRefStatus, refreshRefCollection, subscribeRefStatus } from '../utils/refCache'

// Visible freshness line for public reference data (prices, transit, guides) with a deliberate refresh.
export default function RefStatus({ names, onRefreshed, lang = 'ar', compact = false }) {
  const ar = lang !== 'en'
  const [, bump] = useState(0)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  useEffect(() => subscribeRefStatus(() => bump(n => n + 1)), [])
  const sts = names.map(n => getRefStatus(n))
  const times = sts.map(s => s.at).filter(Boolean)
  const oldest = times.length === sts.length ? Math.min(...times) : null
  const failed = sts.some(s => s.failed)
  const when = oldest ? arDateTime(oldest) : ''
  const stale = sts.some(s => s.state === 'stale')
  let text
  if (!oldest) text = ar ? 'بنعرض بيانات التطبيق المدمجة. لسه مفيش تحديثات اتجلبت من السيرفر على الجهاز ده.' : 'Showing built-in app data. No server update has been fetched on this device yet.'
  else text = (ar ? 'آخر جلب من السيرفر: ' : 'Last fetched from server: ') + when + (stale ? (ar ? ' (ممكن تكون قديمة)' : ' (may be out of date)') : '')
  if (failed) text += ar ? ' · آخر محاولة تحديث فشلت، بنعرض آخر نسخة محفوظة.' : ' · The last refresh failed; showing the last saved copy.'
  const go = async () => {
    setBusy(true); setNote('')
    const out = await Promise.all(names.map(n => refreshRefCollection(n)))
    setBusy(false)
    if (out.every(o => o.throttled)) setNote(ar ? 'اتحدّثت من شوية. جرّب بعد 5 دقايق.' : 'Refreshed a moment ago. Try again in 5 minutes.')
    else onRefreshed && onRefreshed(out)
  }
  if(compact)return <div className="flex w-full flex-wrap items-start gap-2 rounded-2xl border border-line bg-white px-3 py-2 text-xs leading-5 text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-400" data-testid="ref-status">
    <details className="min-w-0 flex-1"><summary className="flex min-h-11 cursor-pointer items-center font-semibold">{oldest?(ar?'آخر تحديث: ':'Updated: ')+when:(ar?'بيانات مدمجة، اتأكد قبل ما تتحرك':'Built-in reference data, check the source before travelling')}{failed?(ar?' · تعذر التحديث':' · refresh failed'):''}</summary><p className="pt-1">{text}</p><p>{ar?'وقت الجلب مش تأكيد لتحديث الأسعار أو المواعيد. المصادر وتواريخ قراءتها في صفحة المصادر.':'Fetch time does not verify fares or schedules. Each item shows its source and date.'}</p></details>
    <button type="button" disabled={busy} onClick={go} className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-line px-2 py-1 font-bold text-brand dark:border-night-line">{busy?(ar?'جاري التحديث':'Refreshing'):(ar?'تحديث':'Refresh')}</button>{note&&<span className="basis-full">{note}</span>}
  </div>
  return (
    <div className="flex flex-wrap items-center gap-2 px-2 text-xs text-slate-600 dark:text-slate-400" data-testid="ref-status">
      <span>{text}</span>
      <button type="button" disabled={busy} onClick={go} className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-2 py-1 font-bold text-brand dark:border-night-line">{busy ? (ar ? 'جاري التحديث...' : 'Refreshing...') : (ar ? 'تحديث' : 'Refresh')}</button>
      {note && <span>{note}</span>}
      <span className="basis-full">{ar ? 'ده وقت تحميل البيانات على جهازك، مش تأكيد إن الأسعار أو المواعيد محدّثة أو متحقق منها رسميًا. راجع المصادر وتواريخ قراءتها في صفحة المصادر.' : 'This is when the data was loaded on your device. It does not confirm prices or times are current or officially verified. Check each item\'s source and date.'}</span>
    </div>
  )
}
