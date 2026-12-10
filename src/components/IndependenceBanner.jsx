import OfficialSources from './OfficialSources'
import {usePublishedIndependence} from '../utils/publishedAreas'

// A calm footnote for screens that show public-service information. It sits at the end of the screen, never at the top.
// compact = the full sentence only (placed under a service page). Otherwise the short sentence plus a small «official sources» expander.
export default function IndependenceBanner({ lang = 'ar', compact = false, className = '' }) {
  const copy = usePublishedIndependence()
  const en = lang === 'en'
  // Item 2 (Muse comparison, 10 Dec): the footnote was a paragraph in the reader's way. Quieter now: pt-2 instead of
  // pt-3 and leading-5 instead of leading-6. The size stays text-xs because the repo's own 12px floor holds on every
  // app screen (tests/typeScaleFloor.test.mjs) - this is the sentence that says the app is not the authority.
  const base = 'border-t border-slate-200/80 pt-2 text-xs font-medium leading-5 text-slate-600 dark:border-night-line dark:text-slate-300 '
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
