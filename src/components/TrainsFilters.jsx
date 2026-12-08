import { X } from 'lucide-react'
import { trEn } from '../utils/i18nContent'

// One sheet for every filter on the trains tab. The chips used to sit loose above the saved reads, and the day
// board had a second set of its own, so nobody could see at once what was narrowing the screen. Each group says
// which list it narrows; the sheet changes nothing until it is closed, and «امسح الفلاتر» clears both groups.
const PERIODS = [['all', 'الكل'], ['dawn', 'فجراً'], ['morning', 'صباحاً'], ['afternoon', 'بعد الظهر'], ['night', 'مساءً']]
const SORTS = [['time', 'حسب القيام'], ['cheap', 'الأرخص أولاً']]

const chip = on => `whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${on ? 'bg-brand text-white' : 'bg-paper border border-line text-slate-600 dark:bg-night dark:border-night-line dark:text-slate-300'}`

export default function TrainsFilters({ lang = 'ar', open = false, onClose, value = {}, boardClasses = [], readClasses = [], onChange, onClear }) {
  if (!open) return null
  const { period = 'all', klass = 'all', sort = 'time', boardKlass = '', availableOnly = false } = value
  const set = patch => onChange?.(patch)
  return <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
    <div role="dialog" aria-modal="true" aria-label={trEn('فلاتر القطارات', lang)} data-testid="trains-filters" onClick={event => event.stopPropagation()} className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 dark:bg-night-2 sm:rounded-3xl">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-extrabold text-nile dark:text-white">{trEn('فلاتر القطارات', lang)}</h4>
        <button type="button" onClick={onClose} aria-label={trEn('إغلاق', lang)} className="rounded-xl bg-slate-100 px-2 py-1 dark:bg-night">×</button>
      </div>

      {boardClasses.length > 0 && <div className="space-y-1.5">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('قطارات اليوم', lang)}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => set({ boardKlass: '' })} className={chip(!boardKlass)}>{trEn('كل الدرجات', lang)}</button>
          {boardClasses.map(name => <button key={name} type="button" onClick={() => set({ boardKlass: name })} className={chip(boardKlass === name)}>{name}</button>)}
        </div>
        <button type="button" onClick={() => set({ availableOnly: !availableOnly })} className={chip(availableOnly)}>{trEn('المتاح بس', lang)}</button>
      </div>}

      <div className="space-y-1.5">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('القراءات المسجلة', lang)}</p>
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map(([id, label]) => <button key={id} type="button" onClick={() => set({ period: id })} className={chip(period === id)}>{trEn(label, lang)}</button>)}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => set({ klass: 'all' })} className={chip(klass === 'all')}>{trEn('كل الدرجات', lang)}</button>
          {readClasses.map(item => <button key={item.id} type="button" onClick={() => set({ klass: item.id })} className={chip(klass === item.id)}>{item.label}</button>)}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SORTS.map(([id, label]) => <button key={id} type="button" onClick={() => set({ sort: id })} className={chip(sort === id)}>{trEn(label, lang)}</button>)}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl bg-nile px-3 text-sm font-bold text-white dark:bg-brand">{trEn('تم', lang)}</button>
        <button type="button" onClick={() => onClear?.()} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300"><X size={14} aria-hidden="true"/> {trEn('امسح الفلاتر', lang)}</button>
      </div>
    </div>
  </div>
}
