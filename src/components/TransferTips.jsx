import { useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import { TRANSFER_TIPS } from '../data/transferTips'
import { arDate } from '../utils/dateFormat.js'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

const MODE = { metro: ts('مترو'), microbus: ts('ميكروباص'), walk: ts('مشي'), bus: ts('أتوبيس') }
const CONF = { medium: ts('ثقة متوسطة'), high: ts('ثقة عالية'), low: ts('ثقة ضعيفة') }

// Community answers for "how do I get there" where no single line exists. Shown as tips, never as official timetables.
export default function TransferTips() {
  const [q, setQ] = useState('')
  const key = q.trim()
  const rows = TRANSFER_TIPS.filter(t => !key || [t.from, t.to, t.summary].some(v => String(v).includes(key)))
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3" data-testid="transfer-tips">
      <h3 className="font-bold text-sm text-nile dark:text-white">{ts('أروح إزاي؟ نصايح تحويل من تجارب ناس')}</h3>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('دي مشاوير مفيش لها خط واحد. الإجابات من تجارب مستخدمين اتفق عليها أكتر من تعليق، مش جدول رسمي ومن غير أسعار. اتأكد من الموقف قبل ما تتحرك.')}</p>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={ts("ابحث باسم المكان...")} className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-white" />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {rows.map(t => (
          <div key={t.id} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1.5 dark:border-night-line dark:bg-night">
            <p className="font-extrabold text-nile dark:text-white">{t.from} ← {t.to}</p>
            <p className="leading-5 text-slate-700 dark:text-slate-200">{t.summary}</p>
            <ol className="list-decimal space-y-0.5 pr-5 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {t.steps.map((s, i) => <li key={i}>{MODE[s.mode] || s.mode}: {s.detail}</li>)}
            </ol>
            {t.caveats && <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">{t.caveats}</p>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>{CONF[t.confidence] || t.confidence}</span>
              <span>{ts('آخر مراجعة')} <bdi>{arDate(t.checkedAt)}</bdi></span>
              {/* 21 Dec 2026 (Ahmed): the tip's pages are cited on the one sources page, under «نصايح المشاوير», and the
                  transit screen keeps the single «المصادر» control that opens it. A count, not a link per tip. */}
              {(() => { const n = t.evidence.filter(e => /^https:\/\//.test(e.url)).length; return n ? <span className="font-bold">{ts('صفحات المصدر')} <bdi className="rf-num">{n}</bdi></span> : null })()}
            </div>
          </div>
        ))}
        {!rows.length && <p role="status" className="text-xs text-slate-500">{ts('مفيش نصيحة مسجلة للمشوار ده لسه.')}</p>}
      </div>
    </div>
  )
}
