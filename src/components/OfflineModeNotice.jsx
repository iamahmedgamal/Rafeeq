import { useState } from 'react'
import { ChevronDown, ChevronUp, WifiOff } from 'lucide-react'
import { OfflineBanner } from './ui/StateViews'
import { offlineEssentials, useOnlineStatus } from '../utils/onlineStatus'

// Slim banner while offline, expandable to show exactly what keeps working from
// on-device data and what needs the connection back.
export default function OfflineModeNotice({ lang = 'ar' }) {
  const offline = useOnlineStatus()
  const [showDetails, setShowDetails] = useState(false)
  if (!offline) return null
  const en = lang === 'en'
  const { works, needsNet } = offlineEssentials(lang)
  return <div className="mb-3 space-y-1.5" role="status" aria-live="polite">
    <OfflineBanner message={en
      ? `No internet right now. Working from what is saved on your phone: ${works.slice(0, 3).map(x => x.label).join(' · ')}${works.length > 3 ? ' and more' : ''}.`
      : `مفيش نت دلوقتي. شغال من المحفوظ على موبايلك: ${works.slice(0, 3).map(x => x.label).join(' · ')}${works.length > 3 ? ' وغيره' : ''}.`} />
    <button type="button" onClick={() => setShowDetails(v => !v)} aria-expanded={showDetails}
      className="inline-flex min-h-11 items-center gap-1 rounded-full bg-amber-100/80 px-3 text-xs font-bold text-amber-950 dark:bg-amber-500/15 dark:text-amber-100">
      <WifiOff size={12} aria-hidden="true" />
      {en ? 'What works offline?' : 'إيه اللي شغال أوفلاين؟'}
      {showDetails ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
    </button>
    {showDetails && <div className="space-y-2 rounded-2xl border border-amber-300/70 bg-amber-50/60 p-3 text-xs leading-5 dark:border-amber-500/30 dark:bg-amber-950/20">
      <div>
        <p className="mb-1 font-extrabold text-emerald-900 dark:text-emerald-200">{en ? 'Working now' : 'شغال دلوقتي'}</p>
        <ul className="flex flex-wrap gap-1.5">{works.map(x => <li key={x.id} className="rounded-full bg-white px-2.5 py-1 font-semibold text-nile shadow-sm dark:bg-night-2 dark:text-slate-200">{x.label}</li>)}</ul>
      </div>
      <div>
        <p className="mb-1 font-extrabold text-amber-900 dark:text-amber-200">{en ? 'Needs the connection back' : 'بيستنى رجوع النت'}</p>
        <ul className="flex flex-wrap gap-1.5">{needsNet.map(x => <li key={x.id} className="rounded-full bg-white/70 px-2.5 py-1 font-semibold text-slate-600 dark:bg-night/60 dark:text-slate-300">{x.label}</li>)}</ul>
      </div>
    </div>}
  </div>
}
