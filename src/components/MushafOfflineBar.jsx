import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { getMushafRunState, stopMushafRun, subscribeMushafRun } from '../utils/mushafOffline'
import { wt } from '../utils/worshipI18n.js'

// The automatic mushaf download is the only thing that fills the offline store without a tap,
// so it says so while it runs and offers both a nondestructive dismiss and an explicit stop.
export default function MushafOfflineBar({ lang = 'ar' }) {
  const [run, setRun] = useState(getMushafRunState)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => subscribeMushafRun(setRun), [])
  // A dismiss belongs to the run that was on screen, not to the session: the next download shows its progress and its
  // stop button again instead of staying silent until the app is reopened (22 Dec 2026).
  useEffect(() => { if (!run.busy) setDismissed(false) }, [run.busy])
  if (!run.busy || !run.total || dismissed) return null
  const en = lang === 'en'
  const pct = Math.max(0, Math.min(100, Math.round((run.done / run.total) * 100)))
  return <div className="mb-3 rounded-2xl border border-line bg-white p-3 shadow-sm dark:border-night-line dark:bg-night-2" role="status" aria-live="polite">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold text-nile dark:text-white">{en ? 'Downloading the mushaf for offline reading' : wt("بيتم تحميل المصحف للقراءة من غير نت")}</p>
      <div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => setDismissed(true)} aria-label={en ? 'Dismiss download progress' : wt("إخفاء تقدم التحميل")} className="grid h-11 w-11 place-items-center rounded-xl text-slate-500"><X size={16}/></button><button type="button" onClick={() => stopMushafRun()} className="inline-flex min-h-11 items-center rounded-xl px-2.5 py-1 text-xs font-bold text-coral">{en ? 'Stop' : wt("إيقاف")}</button></div>
    </div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-softgray dark:bg-night-line">
      <div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} />
    </div>
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{en ? `Page ${run.done} of ${run.total}` : wt("{done} من {total} {unit}", {done: (run.done), total: (run.total), unit: (run.total >= 3 && run.total <= 10 ? wt("صفحات") : wt("صفحة"))})}</p>
  </div>
}
