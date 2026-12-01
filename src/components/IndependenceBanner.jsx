import OfficialSources from './OfficialSources'
import { INDEPENDENCE_TEXT_AR, INDEPENDENCE_TEXT_EN, INDEPENDENCE_SHORT_AR, INDEPENDENCE_SHORT_EN, INDEPENDENCE_CHECK_AR, INDEPENDENCE_CHECK_EN } from '../utils/independenceText'


// One notice for every screen that shows public-service information. compact = text only (for places that sit next to the data).
export default function IndependenceBanner({ lang = 'ar', compact = false, short = false, className = '' }) {
  const en = lang === 'en'
  if (short && !compact) return (
    <div role="note" data-testid="independence-banner" dir={en ? 'ltr' : 'rtl'}
      className={'rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold leading-5 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100 ' + className}>
      <details>
        <summary className="cursor-pointer select-none">{en ? INDEPENDENCE_SHORT_EN : INDEPENDENCE_SHORT_AR} <span className="underline">{en ? 'Official websites' : 'المصادر الرسمية'}</span></summary>
        <p className="mt-2 font-semibold">{en ? INDEPENDENCE_CHECK_EN : INDEPENDENCE_CHECK_AR}</p>
        <div className="mt-2 rounded-xl bg-white/70 p-2 dark:bg-night-2/70"><OfficialSources hideNotice/></div>
      </details>
    </div>
  )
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
