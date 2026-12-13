import { useEffect, useMemo, useState } from 'react'
import { MapPin } from 'lucide-react'
import SourcesLink from './SourcesLink'
import { catalogSearchKey } from '../utils/catalogBrowse.js'
import { buildingDirectionsUrl, loadPlaceCoordinateInventory, placeCoordinateLabel } from '../utils/placeCoordinateInventory.js'

export function PlaceCoordinateLabel({ entry, lang, directions = false }) {
  const href = directions && buildingDirectionsUrl(entry)
  return <div className="space-y-1 text-xs leading-5 text-slate-600 dark:text-slate-300" data-coordinate-precision={entry?.precision || 'none'}>
    <p>{placeCoordinateLabel(entry, lang)}</p>
    {href && <a className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand px-3 font-bold text-white"
      href={href} target="_blank" rel="noreferrer"><MapPin size={14} aria-hidden="true" />{lang === 'en' ? 'Directions' : 'الاتجاهات'}</a>}
  </div>
}

export function usePlaceCoordinateInventory(active = true) {
  const [inventory, setInventory] = useState(null)
  useEffect(() => {
    if (!active) return
    let current = true
    loadPlaceCoordinateInventory().then(data => { if (current) setInventory(data) }, () => {})
    return () => { current = false }
  }, [active])
  return inventory
}

// Includes every imported row, even ones that cannot be joined to a current service or school card.
export default function PlaceCoordinateDirectory({ lang = 'ar', kind = 'office' }) {
  const en = lang === 'en'
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [q, setQ] = useState('')
  const [precision, setPrecision] = useState('')
  const [limit, setLimit] = useState(24)
  useEffect(() => {
    if (!open || data) return
    let current = true
    loadPlaceCoordinateInventory().then(value => { if (current) setData(value) }, () => { if (current) setError(true) })
    return () => { current = false }
  }, [open, data, retry])
  const shown = useMemo(() => {
    if (!data) return []
    const query = catalogSearchKey(q)
    return data.entries.filter(row => (kind === 'office' ? row.type === 'office' : row.type !== 'office') &&
      (!precision || (precision === 'area' ? ['area', 'governorate'].includes(row.precision) : row.precision === precision)) &&
      (!query || catalogSearchKey(`${row.name} ${row.area}`).includes(query)))
  }, [data, kind, precision, q])
  return <details className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2" data-testid="coordinate-directory" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer text-sm font-bold text-nile dark:text-white">{kind === 'office' ? (en ? 'Office locations' : 'دليل مواقع المكاتب') : (en ? 'School and nursery locations' : 'مواقع المدارس والحضانات')}</summary>
    {open && <div className="mt-3 space-y-2">
      {error && !data && <button type="button" onClick={() => { setError(false); setRetry(retry + 1) }} className="min-h-11 font-bold text-brand">{en ? 'Could not load locations. Try again.' : 'المواقع ما اتحمّلتش. حاول تاني.'}</button>}
      {!error && !data && <p role="status" className="text-xs">{en ? 'Loading locations…' : 'جاري تحميل المواقع…'}</p>}
      {data && <>
        {kind === 'office' && <div className="flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>}
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={event => { setQ(event.target.value); setLimit(24) }} aria-label={en ? 'Place name or area' : 'اسم المكان أو المنطقة'} placeholder={en ? 'Name or area' : 'اسم المكان أو المنطقة'} className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-sm dark:border-night-line dark:bg-night" />
          <select aria-label={en ? 'Location precision' : 'دقة الموقع'} value={precision} onChange={event => { setPrecision(event.target.value); setLimit(24) }} className="min-h-11 max-w-full rounded-xl border border-slate-300 px-2 text-sm dark:border-night-line dark:bg-night">
            <option value="">{en ? 'Any precision' : 'كل مستويات الدقة'}</option>
            <option value="exact">{en ? 'Official building location' : 'موقع رسمي للمبنى'}</option>
            <option value="area">{en ? 'Approximate area' : 'منطقة تقريبية'}</option>
            <option value="community">{en ? 'Unofficial map or directory pin' : 'دبوس غير رسمي'}</option>
            <option value="none">{en ? 'No verified point' : 'مفيش نقطة مؤكدة'}</option>
          </select>
        </div>
        <p role="status" className="text-xs text-slate-600 dark:text-slate-300">{shown.length} {en ? 'matches' : 'نتيجة'}</p>
        <ul className="space-y-2">
          {shown.slice(0, limit).map(entry => <li key={entry.index} className="space-y-1 rounded-xl border border-line p-3 dark:border-night-line">
            <p dir="auto" className="break-words text-sm font-bold">{entry.name}</p>
            {entry.area && <p dir="auto" className="text-xs text-slate-500 dark:text-slate-400">{entry.area}</p>}
            <PlaceCoordinateLabel entry={entry} lang={lang} directions />
          </li>)}
        </ul>
        {shown.length > limit && <button className="min-h-11 rounded-xl border border-line px-3 text-xs font-bold text-brand dark:border-night-line" type="button" onClick={() => setLimit(value => value + 24)}>{en ? 'Show more' : 'اعرض أكتر'}</button>}
      </>}
    </div>}
  </details>
}
