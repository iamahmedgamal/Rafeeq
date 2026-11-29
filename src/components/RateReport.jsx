import { useState } from 'react'
import { Star, Flag, Send, CheckCircle2 } from 'lucide-react'
import { buildReport, REPORT_KINDS, REPORT_MAX } from '../utils/reportDraft'

// rateUrl: Play Store listing URL (empty until the app is live there).
// onRateFallback: called when there is no rateUrl (for example open the suggestions screen).
// onSubmitReport(payload) -> Promise: the app stores/sends it (see apply note). Rejecting shows a retry message.
export default function RateReport({ rateUrl = '', onRateFallback, onSubmitReport, appVersion = '' }) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState('info')
  const [text, setText] = useState('')
  const [state, setState] = useState('idle') // idle | sending | sent | failed | short
  const rate = () => {
    if (/^https:\/\//.test(rateUrl)) window.open(rateUrl, '_blank', 'noreferrer')
    else if (onRateFallback) onRateFallback()
  }
  const send = async () => {
    const r = buildReport({ text, kind, appVersion })
    if (!r.ok) { setState('short'); return }
    setState('sending')
    try { await onSubmitReport?.(r.payload); setState('sent'); setText('') }
    catch { setState('failed') }
  }
  const btn = 'inline-flex min-h-11 flex-1 basis-36 items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-bold'
  return (
    <section aria-label="قيّم أو بلّغ" className="space-y-2 rounded-3xl bg-white p-3 shadow-sm dark:bg-night-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={rate} className={btn + ' bg-brass/15 text-amber-900 dark:text-brass'}><Star size={16} aria-hidden="true" />{/^https:\/\//.test(rateUrl) ? 'قيّم رفيق' : 'ادّينا رأيك'}</button>
        <button type="button" aria-expanded={open} onClick={() => { setOpen(o => !o); setState('idle') }} className={btn + ' bg-slate-100 text-nile dark:bg-night dark:text-mint'}><Flag size={16} aria-hidden="true" />بلّغ عن مشكلة</button>
      </div>
      {open && state !== 'sent' && (
        <div className="space-y-2">
          <div role="radiogroup" aria-label="نوع البلاغ" className="flex flex-wrap gap-1.5">
            {REPORT_KINDS.map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => setKind(id)}
                className={'min-h-11 rounded-full px-3 text-[11px] font-bold ' + (kind === id ? 'bg-nile text-white dark:bg-brand' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{label}</button>
            ))}
          </div>
          <textarea aria-label="تفاصيل البلاغ" rows={4} maxLength={REPORT_MAX} value={text} onChange={e => { setText(e.target.value); if (state === 'short') setState('idle') }}
            placeholder="إيه اللي حصل؟ ماتكتبش بياناتك الشخصية."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-brand dark:border-slate-600 dark:bg-slate-700" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">{text.length}/{REPORT_MAX}</span>
            <button type="button" onClick={send} disabled={state === 'sending'} className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-brand px-4 text-xs font-bold text-white disabled:opacity-60"><Send size={15} aria-hidden="true" />{state === 'sending' ? 'جاري الإرسال…' : 'إرسال'}</button>
          </div>
          {state === 'short' && <p role="alert" className="text-[11px] text-amber-800 dark:text-amber-300">اكتب كلمتين على الأقل عشان نفهم المشكلة.</p>}
          {state === 'failed' && <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">البلاغ ما اتبعتش. اتأكد من النت وجرّب تاني، وكلامك لسه موجود.</p>}
        </div>
      )}
      {state === 'sent' && <p role="status" className="flex items-center gap-2 rounded-xl bg-mint-wash/60 p-2.5 text-xs font-bold text-nile dark:bg-brand/15 dark:text-mint"><CheckCircle2 size={16} aria-hidden="true" />وصلنا بلاغك، شكراً ليك.</p>}
    </section>
  )
}
