import { X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { trEn } from '../utils/i18nContent'

// One sheet for every filter on the trains tab. The chips used to sit loose above the saved reads with no titles,
// two of them reading «كل الدرجات», and the sheet opened at a fixed height with a clipped heading and a wide empty
// band under the buttons. This is the reference booking app's shape: a title, one labelled group per list, chips
// that read as one system and line up from the start of the row, and a sheet that is as tall as what is in it.
const PERIODS = [['all', 'الكل'], ['dawn', 'فجراً'], ['morning', 'صباحاً'], ['afternoon', 'بعد الضهر'], ['night', 'مساءً']]
const SORTS = [['time', 'حسب القيام'], ['cheap', 'الأرخص أولاً']]

const chip = on => `min-h-11 whitespace-nowrap rounded-full border px-3 text-xs font-bold ${on ? 'border-brand bg-brand text-white' : 'border border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300'}`

function Group({ title, hint, children }) {
  return <div className="space-y-1.5">
    <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{title}</p>
    {hint && <p className="text-xs leading-5 text-slate-400 dark:text-slate-500">{hint}</p>}
    <div className="flex flex-wrap items-center justify-start gap-1.5">{children}</div>
  </div>
}

export default function TrainsFilters({ lang = 'ar', open = false, onClose, value = {}, boardClasses = [], readClasses = [], onChange, onClear }) {
  if (!open) return null
  const { period = 'all', klass = 'all', sort = 'time', boardKlass = '', availableOnly = false } = value
  const set = patch => onChange?.(patch)
  // Portaled to the body like the trains search sheets: a position:fixed box inside the tab's transformed page
  // container (rf-page-enter carries a transform) is laid out against that box, not the screen, so this sheet was
  // opening thousands of pixels down the page and the person saw nothing when they tapped the filters button.
  return createPortal(<div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
    <div role="dialog" aria-modal="true" aria-label={trEn('فلترة القطارات', lang)} data-testid="trains-filters" onClick={event => event.stopPropagation()} className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-white dark:bg-night-2 sm:rounded-3xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-night-line">
        <h4 className="text-base font-extrabold text-nile dark:text-white">{trEn('فلترة القطارات', lang)}</h4>
        <button type="button" onClick={onClose} aria-label={trEn('إغلاق', lang)} className="min-h-11 rounded-xl bg-slate-100 px-2.5 py-1 text-sm dark:bg-night">×</button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
        {boardClasses.length > 0 && <Group title={trEn('قطارات اليوم', lang)} hint={trEn('القطارات اللي الحجز الرسمي رجّعها للنهارده.', lang)}>
          <button type="button" onClick={() => set({ boardKlass: '' })} className={chip(!boardKlass)} aria-pressed={!boardKlass}>{trEn('الكل', lang)}</button>
          {boardClasses.map(name => <button key={name} type="button" onClick={() => set({ boardKlass: name })} className={chip(boardKlass === name)} aria-pressed={boardKlass === name}>{name}</button>)}
          <button type="button" onClick={() => set({ availableOnly: !availableOnly })} className={chip(availableOnly)} aria-pressed={availableOnly}>{trEn('المتاح بس', lang)}</button>
        </Group>}

        <Group title={trEn('القراءات المسجلة', lang)} hint={trEn('الرحلات المسجلة من الموقع الرسمي، مش مواعيد النهارده.', lang)}>
          {PERIODS.map(([id, label]) => <button key={id} type="button" onClick={() => set({ period: id })} className={chip(period === id)} aria-pressed={period === id}>{trEn(label, lang)}</button>)}
        </Group>

        {/* The list the tab hands in carries its own «الكل»; the chip above already is that choice, so a second
            one would be the same button twice. */}
        <Group title={trEn('درجة القراءة', lang)}>
          <button type="button" onClick={() => set({ klass: 'all' })} className={chip(klass === 'all')} aria-pressed={klass === 'all'}>{trEn('الكل', lang)}</button>
          {readClasses.filter(item => item.id !== 'all').map(item => <button key={item.id} type="button" onClick={() => set({ klass: item.id })} className={chip(klass === item.id)} aria-pressed={klass === item.id}>{item.label}</button>)}
        </Group>

        <Group title={trEn('الترتيب', lang)}>
          {SORTS.map(([id, label]) => <button key={id} type="button" onClick={() => set({ sort: id })} className={chip(sort === id)} aria-pressed={sort === id}>{trEn(label, lang)}</button>)}
        </Group>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-4 py-3 dark:border-night-line">
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl bg-nile px-3 text-sm font-bold text-white dark:bg-brand">{trEn('تم', lang)}</button>
        <button type="button" onClick={() => onClear?.()} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300"><X size={14} aria-hidden="true"/> {trEn('امسح الفلاتر', lang)}</button>
      </div>
    </div>
  </div>, document.body)
}
