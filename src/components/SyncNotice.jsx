import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { SYNC_EVENT } from '../utils/userDataSyncRunner'
import { restoreLine, syncFailedLine } from '../utils/userRestore'

// What the sync did, said out loud once, in the app's own language.
//
// Two things the user must not have to guess: that their records came back on this device, and that a
// record left because another phone deleted it. The second is why this exists: a row that disappears
// with no word reads as data loss, and the user cannot tell a delete they made from a bug.
//
// It draws nothing when there is nothing to say, and it never blocks: the line sits in the page and
// can be dismissed.
export default function SyncNotice({ lang = 'ar' }) {
  const en = lang === 'en'
  const [lines, setLines] = useState([])
  useEffect(() => {
    const onSync = (event) => {
      const detail = event?.detail || {}
      const next = [
        Number(detail.restoredCount || 0) > 0 || Number(detail.removedCount || 0) > 0
          ? restoreLine(detail.restored || {}, detail.removed || {}, lang)
          : null,
        detail.failedLine || (Number(detail.failedCount || 0) > 0 ? syncFailedLine(detail.failedByCollection || {}, lang) : null),
      ].filter(Boolean)
      if (next.length) setLines(next)
    }
    window.addEventListener(SYNC_EVENT, onSync)
    return () => window.removeEventListener(SYNC_EVENT, onSync)
  }, [lang])
  if (!lines.length) return null
  return <div role="status" aria-live="polite" className="mb-3 rounded-2xl border border-line bg-white/95 p-3 text-xs leading-5 shadow-sm dark:border-night-line dark:bg-night-2">
    {lines.map((line) => <p key={line} className="font-semibold text-slate-700 dark:text-slate-200">{line}</p>)}
    <button type="button" onClick={() => setLines([])} aria-label={en ? 'Dismiss message' : 'اقفل الرسالة'}
      className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-full bg-paper px-3 font-bold text-slate-600 dark:bg-night dark:text-slate-300">
      <X size={12} aria-hidden="true" />{en ? 'Dismiss' : 'اقفل'}
    </button>
  </div>
}
