import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Inbox, Loader2, WifiOff } from 'lucide-react'
import { trEn } from '../../utils/i18nContent'

const TONE_CLS = {
  emerald: 'bg-mint/60 text-navy dark:bg-emerald/20 dark:text-mint',
  gold: 'bg-gold/15 text-gold dark:bg-gold/20 dark:text-gold',
  coral: 'bg-coral/15 text-coral dark:bg-coral/20 dark:text-coral',
  neutral: 'bg-softgray text-ink dark:bg-night-line dark:text-softgray'
}

export function StatusBadge({ label, tone = 'neutral' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE_CLS[tone] || TONE_CLS.neutral}`}>
      {label}
    </span>
  )
}

// No default status and no default label. A green «محدّث» chip that nothing measured is the same lie as a
// red «مقفلة» chip over working notifications, so a badge with no status renders nothing at all.
export function FreshnessBadge({ status, label }) {
  if (!status) return null
  const tone = status === 'fresh' ? 'emerald' : status === 'aging' ? 'gold' : status === 'stale' ? 'coral' : 'neutral'
  const text = label || (status === 'fresh' ? 'محدّث' : status === 'aging' ? 'محتاج تحديث' : status === 'stale' ? 'قديم' : '')
  if (!text) return null
  return <StatusBadge label={text} tone={tone} />
}

export function OfflineBanner({ message = 'أنت تعمل الآن بدون اتصال — يتم عرض البيانات المحفوظة محلياً.' }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
      <WifiOff aria-hidden="true" size={15} className="shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function SectionCard({ children, className = '' }) {
  return (
    <div className={`rounded-[20px] border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 ${className}`}>
      {children}
    </div>
  )
}

// A horizontal chip row that scrolls. No edge fade and no negative margin: the fade made the chip at the
// end read as a cut-off sliver, and the negative margin on the services row clipped it under the card edge.
// Every screen that scrolls chips uses this one string, so the fix lands once.
export const CHIP_ROW_CLS = 'flex gap-1.5 overflow-x-auto px-1 pb-0.5 scroll-px-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)] '


// A chip row that scrolls past the edge used to fade both ends for ever, so the last chip stayed dim even when the row
// had nothing left to show. The fade now follows the scroll position: only the side with more content is faded.
function useScrollEdgeFade(enabled) {
  const ref = useRef(null)
  const [fade, setFade] = useState({ left: false, right: false })
  useEffect(() => {
    if (!enabled) return
    const el = ref.current
    if (!el) return
    const update = () => {
      const max = el.scrollWidth - el.clientWidth
      if (max <= 2) { setFade(f => (f.left || f.right ? { left: false, right: false } : f)); return }
      const pos = Math.abs(el.scrollLeft)
      const rtl = getComputedStyle(el).direction === 'rtl'
      const more = max - pos > 2
      const back = pos > 2
      const next = rtl ? { left: more, right: back } : { left: back, right: more }
      setFade(f => (f.left === next.left && f.right === next.right ? f : next))
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    ro?.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      ro?.disconnect()
    }
  }, [enabled])
  const style = fade.left || fade.right
    ? { maskImage: `linear-gradient(to right, ${fade.left ? 'transparent' : 'black'}, black 24px, black calc(100% - 24px), ${fade.right ? 'transparent' : 'black'})`, WebkitMaskImage: `linear-gradient(to right, ${fade.left ? 'transparent' : 'black'}, black 24px, black calc(100% - 24px), ${fade.right ? 'transparent' : 'black'})` }
    : undefined
  return [ref, style]
}

export function SectionSwitch({ label, value, onChange, options, grid = false, scroll = false, compact = false, wrap = false, bare = false }) {
  const [rowRef, rowStyle] = useScrollEdgeFade(scroll)
  // The compact row holds five chips on the worship screen. With gap-1 and px-1.5 chrome it needed 337px inside a
  // 326px box at 360, so the last chip («المسبحة») was cut mid-pill on the commonest phone width. The chrome now
  // costs 12px less and the five fit without scrolling at 360; narrower screens still scroll, with the edge fade.
  return <div ref={scroll ? rowRef : undefined} style={scroll ? rowStyle : undefined} role="group" aria-label={label} className={(wrap ? "flex flex-wrap gap-1.5 px-1 max-[379px]:flex-nowrap max-[379px]:overflow-x-auto max-[379px]:pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden " : compact ? "flex gap-0.5 overflow-x-auto px-1 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden " : scroll ? CHIP_ROW_CLS : grid ? "grid auto-rows-fr grid-cols-2 gap-1.5 " : "grid auto-rows-fr grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-1.5 ") + (bare ? "flex flex-wrap gap-1.5 " : "rounded-2xl border border-line bg-paper p-1.5 dark:border-night-line dark:bg-night")}>
    {options.map(([key, name, Icon]) => {
      const selected = key === value
      // An odd last cell spans both columns: seven tabs in a two-column grid otherwise leave one chip
      // half-width on its own row, which reads as a mistake rather than as a grid.
      const loneLast = grid && options.length % 2 === 1 && key === options[options.length - 1][0]
      return <button type="button" key={key} aria-pressed={selected} onClick={() => onChange(key)}
        className={(compact ? (scroll ? 'shrink-0 ' : 'flex-1 ') : wrap ? 'grow max-[379px]:shrink-0 ' : scroll ? 'shrink-0 ' : loneLast ? 'col-span-2 ' : grid ? '' : 'flex-1 basis-0 ') + 'rf-press inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl ' + (compact ? 'px-1' : 'px-2.5') + ' py-2 text-xs font-bold transition-colors ' +
          // 9 Dec (app-screens pass, Ahmed): a selected section says «you are here», not «press me». It used to be a
          // solid nile pill, which made every screen carry a second accent next to its primary action - on «بيتك» the
          // selected tile was as loud as «إضافة فرد». It is a white pill with a nile ring and nile bold text now: the
          // state is still visible by fill and ring, still exposed by aria-pressed, and it no longer competes.
          (selected ? 'bg-white text-nile font-extrabold ring-1 ring-nile shadow-sm dark:bg-night-2 dark:text-mint dark:ring-mint' : bare ? 'bg-transparent text-slate-600 hover:bg-white/70 dark:text-slate-300' : 'bg-transparent text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-night-line')}>
        {Icon && !compact && <Icon aria-hidden="true" size={15} className="shrink-0" />}
        <span className={scroll || wrap ? "whitespace-nowrap" : "min-w-0 text-center leading-4 [overflow-wrap:anywhere]"}>{name}</span>
      </button>
    })}
  </div>
}

export function LoadingState({ text = 'جاري التحميل...' }) {
  return (
    <div className="space-y-3">
      <div role="status" className="flex items-center justify-center gap-2 rounded-3xl border border-softgray bg-white p-5 text-center shadow-sm dark:border-night-line dark:bg-night-2">
        <Loader2 aria-hidden="true" size={18} className="motion-safe:animate-spin text-emerald" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">{text}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rf-skeleton h-24 rounded-3xl" />
        <div className="rf-skeleton h-24 rounded-3xl" />
      </div>
      <div className="rf-skeleton h-20 rounded-3xl" />
    </div>
  )
}

// The default used to be «لا توجد بيانات حالياً» — a sentence that reports absence and nothing else, and the
// kind of default that teaches every new screen to say nothing (Ahmed, from Aslak's build, 8 Dec). The default
// now speaks like a person, and the rule that goes with it is enforced by test: every caller passes a
// description that says what to do next, because a title alone is exactly the state he complained about.
// Both states take the reader's language: the app ships Arabic and English (EN_UI in src/utils/i18nContent.js is
// the only other locale map), and an Arabic button under an English sentence is the same defect as an Arabic
// sentence under an English heading. A caller that does not pass lang keeps the Arabic default it had before.
export function EmptyState({ title = 'لسه مفيش حاجة هنا.', description = '', action = null, lang = 'ar' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-softgray bg-white p-6 text-center shadow-sm dark:border-night-line dark:bg-night-2">
      <Inbox size={24} className="text-emerald" />
      <p className="text-sm font-bold text-ink dark:text-softgray">{trEn(title, lang)}</p>
      {description && <p className="max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{trEn(description, lang)}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ title = 'تعذر إتمام الطلب', description = '', onRetry = null, lang = 'ar' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-coral/40 bg-white p-6 text-center shadow-sm dark:border-coral/30 dark:bg-night-2">
      <AlertCircle size={24} className="text-coral" />
      <p className="text-sm font-bold text-ink dark:text-softgray">{trEn(title, lang)}</p>
      {description && <p className="max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{trEn(description, lang)}</p>}
      {onRetry && (
        <button onClick={onRetry} className="mt-1 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-xs font-bold text-white">
          {trEn('إعادة المحاولة', lang)}
        </button>
      )}
    </div>
  )
}
