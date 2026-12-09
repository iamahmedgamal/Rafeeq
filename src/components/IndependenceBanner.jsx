import OfficialSources from './OfficialSources'
import {usePublishedIndependence} from '../utils/publishedAreas'

// A calm footnote for screens that show public-service information. It sits at the end of the screen, never at the top.
// compact = the full sentence only (placed under a service page). Otherwise the short sentence plus a small «official sources» expander.
export default function IndependenceBanner({ lang = 'ar', compact = false, className = '' }) {
  const copy = usePublishedIndependence()
  const en = lang === 'en'
  const base = 'border-t border-slate-200/80 pt-3 text-xs font-medium leading-6 text-slate-600 dark:border-night-line dark:text-slate-300 '
  if (compact) return (
    <p role="note" data-testid="independence-banner" dir={en ? 'ltr' : 'rtl'} className={base + className}>{en ? copy.textEn : copy.textAr}</p>
  )
  return (
    <div role="note" data-testid="independence-banner" dir={en ? 'ltr' : 'rtl'} className={base + className}>
      <p>{en ? copy.shortEn : copy.shortAr} {en ? copy.checkEn : copy.checkAr}</p>
      <details className="mt-1">
        <summary className="inline-block cursor-pointer select-none font-bold text-brand-ink underline dark:text-mint">{en ? 'Official websites' : 'المصادر الرسمية'}</summary>
        <div className="mt-2"><OfficialSources hideNotice lang={lang} /></div>
      </details>
    </div>
  )
}
