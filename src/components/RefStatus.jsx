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
  if(compact)return <div className="flex w-full flex-wrap items-center gap-2 px-1 text-xs leading-5 text-slate-500 dark:text-slate-400" data-testid="ref-status-compact">
    {/* 9 Dec, second pass (Ahmed): the freshness line opened the transport screen as a bordered card with a boxed
        «تحديث» button, so the first thing a rider met was chrome about our data. It is one quiet line now, and the
        refresh is a small underlined word beside it, not a button in a box. The honest sentence is still there,
        one tap away, because it says what the timestamp does and does not mean. */}
    <details className="min-w-0 flex-1"><summary className="flex min-h-9 cursor-pointer items-center font-semibold">{oldest?(ar?'آخر تحديث: ':'Updated: ')+when:(ar?'بيانات مدمجة، اتأكد قبل ما تتحرك':'Built-in data, check before you go')}</summary>
      <span className="mt-1 block">{text}</span>
      <span className="mt-1 block">{ar ? 'ده وقت تحميل البيانات على جهازك، مش تأكيد إن الأسعار أو المواعيد محدّثة أو متحقق منها رسميًا. راجع المصادر الرسمية قبل ما تعتمد عليها.' : 'This is when the data was downloaded to your device, not confirmation that prices or times are current or officially verified. Check official sources before relying on it.'}</span>
    </details>
    <button type="button" disabled={busy} onClick={go} className="shrink-0 text-xs font-bold text-brand underline underline-offset-2 disabled:opacity-60 dark:text-mint">{busy?(ar?'بنحدّث…':'Refreshing…'):(ar?'تحديث':'Refresh')}</button>
    {note&&<span className="basis-full">{note}</span>}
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
