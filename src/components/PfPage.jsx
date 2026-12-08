import { createPortal } from 'react-dom'
import { ChevronRight } from 'lucide-react'
import { useModal } from '../utils/useModal'

// A full screen, not a sheet. A list of 108 services with its own search field needs the whole height and a
// way back, and the tab bar must not sit over the last row of it.
export default function PfPage({ open, onClose, title, lang = 'ar', children }) {
  const panelRef = useModal(open, onClose)
  if (!open) return null
  return createPortal(<div className="fixed inset-0 z-[120] flex flex-col bg-white dark:bg-night" role="dialog" aria-modal="true" aria-label={title}>
    <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night">
      <button type="button" onClick={onClose} aria-label={lang === 'en' ? 'Back' : 'رجوع'} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper text-slate-600 dark:bg-night-2 dark:text-slate-200"><ChevronRight size={18}/></button>
      <h1 className="min-w-0 flex-1 truncate text-base font-bold text-nile dark:text-white">{title}</h1>
    </div>
    <div ref={panelRef} tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-3">{children}</div>
  </div>, document.body)
}
