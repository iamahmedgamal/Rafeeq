import OfficialSources from './OfficialSources'
import { INDEPENDENCE_TEXT_AR, INDEPENDENCE_TEXT_EN } from '../utils/independenceText'


// One notice for every screen that shows public-service information. compact = text only (for places that sit next to the data).
export default function IndependenceBanner({ lang = 'ar', compact = false, className = '' }) {
  const en = lang === 'en'
  return (
    <div role="note" data-testid="independence-banner" dir={en ? 'ltr' : 'rtl'}
      className={'rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm font-bold leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100 ' + className}>
      <p>{en ? INDEPENDENCE_TEXT_EN : INDEPENDENCE_TEXT_AR}</p>
      {!compact && <details className="mt-2 text-xs font-semibold">
        <summary className="cursor-pointer select-none font-extrabold underline">{en ? 'Official websites' : 'المصادر الرسمية'}</summary>
        <div className="mt-2 rounded-xl bg-white/70 p-2 dark:bg-night-2/70"><OfficialSources hideNotice/></div>
      </details>}
    </div>
  )
}
