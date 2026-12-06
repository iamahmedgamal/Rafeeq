import { useState } from 'react'
import { Compass, MapPin } from 'lucide-react'
import { PLACES_BY_SERVICE } from '../data/places'
import { BUILTIN } from '../data/services'
import { getCurrentCoords } from '../utils/location'
import { placeMapUrl } from '../utils/placeDiscovery'
import { nearestAcross, distanceLabel } from '../utils/nearest'
import { haptic } from '../utils/haptics'

const SERVICE_NAMES = Object.fromEntries(BUILTIN.map(s => [s.id, s.name]))
// One entry per physical office: the same building often serves several services.
const ALL_OFFICES = (() => {
  const seen = new Set()
  const out = []
  for (const [serviceId, places] of Object.entries(PLACES_BY_SERVICE)) {
    for (const p of places || []) {
      const key = p.id || p.name
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ ...p, serviceId })
    }
  }
  return out
})()

// Cross-service «nearest government office to me» from device GPS (permission-based),
// straight-line distance over the directory's coordinates, directions via maps URL.
export default function NearestOffice({ lang = 'ar', inline = false }) {
  const en = lang === 'en'
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const locate = async () => {
    haptic(10); setBusy(true); setResult(null)
    const res = await getCurrentCoords()
    if (!res.ok) { setResult({ error: res.error }); setBusy(false); return }
    const hits = nearestAcross([{ kind: 'office', label: en ? 'Office' : 'مكتب', items: ALL_OFFICES }], res.lat, res.lng, { perKind: 3, total: 3 })
    setResult(hits.length ? { hits } : { error: en ? 'No usable office coordinates to compare yet.' : 'مفيش إحداثيات مكاتب صالحة للمقارنة دلوقتي. ابحث بالاسم والعنوان.' })
    setBusy(false)
  }
  const Wrap = inline ? 'div' : 'div'
  return <Wrap className={inline ? 'contents' : 'space-y-2'} data-testid="nearest-office">
    <button type="button" onClick={locate} disabled={busy}
      className={'rf-tap ' + (inline ? 'inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-paper px-2 text-xs font-bold text-nile disabled:opacity-60 dark:bg-night dark:text-mint' : 'inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-bold text-brand disabled:opacity-60 dark:border-night-line dark:bg-night-2 dark:text-mint')}>
      <Compass size={15} aria-hidden="true" />{busy ? (en ? 'Locating you…' : 'بنحدد موقعك...') : inline ? (en ? 'Nearest office' : 'أقرب مكتب') : (en ? 'Nearest offices to me' : 'أقرب مكتب لموقعي دلوقتي')}
    </button>
    {result?.error && <p className={(inline ? 'w-full ' : '') + "rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"}>{result.error}</p>}
    {result?.hits && <div className={'rf-page-enter ' + (inline ? 'w-full ' : '') + "space-y-1.5 rounded-2xl border border-emerald/30 bg-emerald/10 p-2.5"}>
      <p className="text-xs font-extrabold text-nile dark:text-white">{en ? 'Closest offices' : 'أقرب المكاتب'} <span className="font-semibold text-slate-500 dark:text-slate-400">{en ? '(approximate straight-line distance)' : '(مسافة خط مستقيم تقريبية)'}</span></p>
      <ul className="space-y-1.5">{result.hits.map(h => <li key={h.item.id || h.name} className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs dark:bg-night-2/80">
        <span className="min-w-0">
          <span className="block break-words font-bold">{h.name}</span>
          <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{SERVICE_NAMES[h.item.serviceId] || ''} · <span dir="ltr">{distanceLabel(h.km, lang)}</span></span>
          {/^https:\/\//i.test(h.item.sourceUrl || h.item.url || '')
            ? <a data-testid="nearest-office-source" href={h.item.sourceUrl || h.item.url} target="_blank" rel="noreferrer" className="block text-xs font-bold text-brand underline dark:text-mint">{en ? 'Source' : 'المصدر'}</a>
            : <span data-testid="nearest-office-no-source" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{en ? 'No source link for this office. Confirm before you go.' : 'مفيش رابط مصدر للمكتب ده. اتأكد قبل ما تروح.'}</span>}
        </span>
        <a href={placeMapUrl(h.item)} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><MapPin size={13} aria-hidden="true" />{en ? 'Directions' : 'ودّيني'}</a>
      </li>)}</ul>
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{en ? 'Coordinates are approximate, not live status. Confirm before you go.' : 'الإحداثيات تقريبية ومش حالة تشغيل حية. اتأكد من المكتب قبل ما تتحرك.'}</p>
    </div>}
  </Wrap>
}
