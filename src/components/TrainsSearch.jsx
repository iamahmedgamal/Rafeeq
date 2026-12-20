import { useEffect, useMemo, useRef, useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import { createPortal } from 'react-dom'
import { ArrowLeftRight, Search, SlidersHorizontal } from 'lucide-react'
import DatePicker from './ui/DatePicker'
import { ENR_STATIONS, allEnrStations } from '../data/enrStations.js'
import { trEn } from '../utils/i18nContent'
import { enrPlaceAr, loadEnrStationNames } from '../utils/enrDay.js'
import { todayIso } from '../utils/dateFormat.js'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

// One route and one day for the whole trains tab. Before this, the day board and the catalogue search each had
// their own from/to pickers and their own day field, so two answers on the same screen could be about two
// different journeys. Both lists now read this selection, and this is the only place it is set.
const searchKey = value => String(value ?? '')
  .normalize('NFKC')
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim()

export default function TrainsSearch({ lang = 'ar', from = '', to = '', date = '', onChange, onSearch, onOpenFilters, filterCount = 0 }) {
  const [picker, setPicker] = useState('')
  // The same sheet as the metro tab: it opens at a usable height and drags or taps to the full screen.
  const [sheetTall, setSheetTall] = useState(false)
  // 9 Dec 2026: the sheet is as tall as its results, up to 70vh, instead of standing at a fixed 70vh. One station
  // left 391px of blank sheet under the single row («الفراغ الكبير», Ahmed's 00:09 video); the full 39-station list
  // still opens at 70vh and scrolls. The handle still takes it to the full screen: the tall state carries its own
  // height, because a max-height alone leaves the tap doing nothing on a short list.
  const sheetStyle = sheetTall ? { height: '92vh', maxHeight: '92vh' } : { maxHeight: '70vh' }
  const sheetDrag = useRef(null)
  const [query, setQuery] = useState('')
  // The sheet opens on the stations the app ships with, and a typed search reaches the railway's own list: 667
  // stations, not the 39. Before this the picker offered 39 of them, so 98 of the day's 201 lines could not be
  // chosen at all. Nothing renders the full list - the search is the only way in, and the sheet stays short.
  const [officialReady, setOfficialReady] = useState(false)
  useEffect(() => {
    let live = true
    loadEnrStationNames().then(() => { if (live) setOfficialReady(true) }).catch(() => {})
    return () => { live = false }
  }, [])
  const options = useMemo(() => {
    const q = searchKey(query)
    // A station answers to the names people use for it, not only its ENR name: «بشتيل» finds «صعيد مصر».
    const pool = q && officialReady ? allEnrStations() : ENR_STATIONS
    return pool.filter(station => !q || searchKey(station.ar).includes(q) || searchKey(station.en).includes(q)
      || (station.also || []).some(name => searchKey(name).includes(q))).slice(0, 40)
  }, [query, officialReady])
  const set = patch => onChange?.({ from, to, date, ...patch })
  const pick = name => {
    if (picker === 'from') set({ from: name })
    else set({ to: name })
    setPicker('')
    setQuery('')
  }
  const station = (kind, value, label) => (
    <button key={kind} type="button" onClick={() => { setQuery(''); setPicker(kind) }} data-testid={`trains-pick-${kind}`} className="min-h-11 flex min-w-0 flex-col items-start gap-0.5 rounded-2xl border border-line bg-paper px-3 py-2 text-start dark:border-night-line dark:bg-night">
      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span>
      <span className="w-full truncate font-extrabold text-nile dark:text-white">{value ? enrPlaceAr(value) : trEn('اختار محطة', lang)}</span>
    </button>
  )
  return <section data-testid="trains-search" aria-label={trEn('دور على قطار بين محطتين', lang)} className="space-y-2 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
    <h3 className="flex items-center gap-1 text-base font-extrabold text-nile dark:text-white"><Search size={16} aria-hidden="true"/> {trEn('دور على قطار', lang)}</h3>
    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
      {station('from', from, trEn('محطة القيام', lang))}
      {station('to', to, trEn('محطة النزول', lang))}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => set({ from: to, to: from })} className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-brand dark:text-mint"><ArrowLeftRight size={14} aria-hidden="true"/> {trEn('بدّل المحطتين', lang)}</button>
      <DatePicker lang={lang} label={trEn('يوم السفر', lang)} value={date} min={todayIso()} onChange={next => set({ date: next })} className="rounded-xl border border-line bg-paper px-3 py-1.5 text-xs dark:border-night-line dark:bg-night" />
      {/* 9 Dec, the eye pass: the chip read «9 ديسمبر 2026» with nothing saying which day that is, and a rider who
          did not open the picker could take it for a fixed value. It says «النهارده» when the date is today. */}
      {date === todayIso() && <span data-testid="trains-date-today" className="rounded-full bg-mint-wash px-2 py-0.5 text-xs font-bold text-brand-ink dark:bg-brand/15 dark:text-mint">{trEn('النهارده', lang)}</span>}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => onSearch?.()} disabled={!from || !to || from === to || !date} data-testid="trains-search-go" className="min-h-11 flex-1 rounded-xl bg-nile px-4 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:bg-brand">{trEn('ابحث', lang)}</button>
      <button type="button" onClick={() => onOpenFilters?.()} data-testid="trains-filters-open" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300"><SlidersHorizontal size={14} aria-hidden="true"/> {trEn('فلاتر', lang)}{filterCount > 0 ? ` (${filterCount})` : ''}</button>
    </div>
    {/* Portaled to the body, like the metro sheet and the date sheet: a position:fixed box inside the tab's
        transformed page container (rf-page-enter carries a transform) is laid out against that box, not the screen,
        so the sheet's bottom landed 14px below the screen at 390x844 and 26px above it at 320x640. */}
    {picker && createPortal(<div onClick={() => setPicker('')} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={picker === 'from' ? trEn('محطة القيام', lang) : trEn('محطة النزول', lang)} onClick={event => event.stopPropagation()} style={sheetStyle} className="rf-sheet-panel flex w-full max-w-md flex-col gap-2 rounded-t-3xl bg-white p-4 dark:bg-night-2 sm:rounded-3xl">
        <div role="button" tabIndex={0} aria-label={ts("اسحب القائمة لتكبيرها أو تصغيرها")}
          onPointerDown={e=>{sheetDrag.current={y:e.clientY}}}
          onPointerMove={e=>{if(!sheetDrag.current)return;const dy=e.clientY-sheetDrag.current.y;if(dy<-40){setSheetTall(true);sheetDrag.current=null}else if(dy>40){setSheetTall(false);sheetDrag.current=null}}}
          onPointerUp={()=>{sheetDrag.current=null}}
          onPointerCancel={()=>{sheetDrag.current=null}}
          onClick={()=>setSheetTall(v=>!v)}
          className="mx-auto mb-1 flex h-6 w-16 shrink-0 cursor-grab touch-none items-center justify-center rounded-full bg-slate-200 dark:bg-night">
          <span className="h-1.5 w-10 rounded-full bg-slate-400 dark:bg-slate-500"/>
        </div>
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-nile dark:text-white">{picker === 'from' ? trEn('اختار محطة القيام', lang) : trEn('اختار محطة النزول', lang)}</h4>
          <button type="button" onClick={() => setPicker('')} aria-label={trEn('إغلاق', lang)} className="grid min-h-11 min-w-11 place-items-center rounded-xl bg-slate-100 px-2 py-1 dark:bg-night">×</button>
        </div>
        <input autoFocus type="search" aria-label={trEn('اكتب اسم المحطة', lang)} value={query} onChange={event => setQuery(event.target.value)} placeholder={trEn('اكتب اسم المحطة', lang)} className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night"/>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {options.map(item => <button key={item.id} type="button" onClick={() => pick(item.ar)} className="min-h-11 flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-bold hover:bg-slate-50 dark:hover:bg-night">
            <span>{enrPlaceAr(item.ar)}</span>
            <bdi dir="ltr" className="text-slate-400">{item.en}</bdi>
          </button>)}
          {!options.length && <p role="status" className="py-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{trEn('مفيش محطة بالاسم ده في المحطات اللي الحجز الرسمي بيعرفها. جرّب حروف أقل.', lang)}</p>}
        </div>
      </div>
    </div>, document.body)}
  </section>
}
