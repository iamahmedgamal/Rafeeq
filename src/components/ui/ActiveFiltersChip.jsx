import { X } from 'lucide-react'

// Two filters narrowed the board to nothing and the screen only said there was no train that day, with no way back
// except remembering which chips were on. This sits in that empty state, says how many filters are on and undoes
// them in one tap. One component, mounted by every list that can be emptied by its own filters, so the two of them
// never say different things. It renders only when the emptiness is the filters' doing: with rows on screen, or with
// no filter on, it is nothing at all.
export function ActiveFiltersChip({ count = 0, hasRows = false, onClear = null, lang = 'ar', className = '' }) {
  if (hasRows || count < 1 || typeof onClear !== 'function') return null
  const en = lang === 'en'
  return (
    <button
      type="button"
      dir={en ? 'ltr' : 'rtl'}
      onClick={onClear}
      aria-label={en ? `Clear filters (${count})` : `امسح الفلاتر (${count})`}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-4 text-xs font-bold text-brand active:bg-brand/20 dark:border-mint/30 dark:bg-mint/10 dark:text-mint ${className}`}
    >
      <span>{en ? `${count} filter${count === 1 ? '' : 's'} on — clear` : `الفلاتر شغّالة: ${count} — امسحها`}</span>
      <X aria-hidden="true" size={14} />
    </button>
  )
}

export default ActiveFiltersChip
