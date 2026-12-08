import { Sparkles } from 'lucide-react'
import { HEALTH_FEATURES } from '../utils/features.js'

// Inline card shown at the moment a Free limit is reached: what the limit is, what Pro gives,
// and a button to the Pro card. Never blocks anything and never shown to active Pro users.
export const OPEN_PRO_EVENT = 'rfq_open_pro'
export default function ProLimitCard({ text = '', lang = 'ar' }) {
  const en = lang === 'en'
  return (
    <div role="status" className="rounded-2xl border border-gold/40 bg-gold/10 p-3 text-xs leading-6 text-ink dark:text-softgray">
      <p className="flex items-start gap-2 font-bold"><Sparkles size={15} className="mt-1 shrink-0 text-gold" aria-hidden="true" /><span>{text}</span></p>
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_PRO_EVENT))} className="mt-2 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white">
        {en ? (HEALTH_FEATURES ? 'See Rafeeq Pro' : 'See premium features') : (HEALTH_FEATURES ? 'شوف رفيق برو' : 'شوف المزايا')}
      </button>
    </div>
  )
}
