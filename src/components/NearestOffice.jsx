import { useEffect, useMemo, useState } from 'react'
import { Compass, MapPin, Phone } from 'lucide-react'
import { PLACES_BY_SERVICE } from '../data/places'
import { BUILTIN } from '../data/services'
import { getCurrentCoords } from '../utils/location'
import { placeMapUrl } from '../utils/placeDiscovery'
import { telHref } from '../utils/telHref'
import { nearestAcross, distanceLabel } from '../utils/nearest'
import { haptic } from '../utils/haptics'
import { isNativeApp, openAppSettings } from '../utils/nativeSystem'
import { fixHamza } from '../utils/arabicHamza'
import { officesFor } from '../utils/nearestOffices'
import { normalizeAppContent } from '../utils/appContent'
import { usePublishedConfig } from '../utils/publishedConfig'
const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }

const SERVICE_NAMES = Object.fromEntries(BUILTIN.map(s => [s.id, s.name]))
// Cross-service «nearest government office to me» from device GPS (permission-based),
// straight-line distance over the directory's coordinates, directions via maps URL.
// `single` answers one question — which office is closest — instead of ranking three: Ahmed, 10 Dec, item 20,
// «أقرب مكتب ليا» used to open a list when he asked it for one office. `ask` lets a caller that owns its own
// button (the service card) trigger the same fix without mounting a second copy of this component, and
// `hideButton` keeps the card from showing two «أقرب مكتب» buttons.
export default function NearestOffice({ lang = 'ar', inline = false, single = false, ask = 0, hideButton = false }) {
  const en = lang === 'en'
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const content = usePublishedConfig('appContent', normalizeAppContent)
  const allOffices = useMemo(() => officesFor(content?.items), [content])
  const locate = async () => {
    haptic(10); setBusy(true); setResult(null)
    const res = await getCurrentCoords()
    if (!res.ok) { setResult({ error: res.error }); setBusy(false); return }
    const many = single ? { perKind: 1, total: 1 } : { perKind: 3, total: 3 }
    const hits = nearestAcross([{ kind: 'office', label: en ? 'Office' : 'مكتب', items: allOffices }], res.lat, res.lng, many)
    setResult(hits.length ? { hits } : { error: en ? 'No usable office coordinates to compare yet.' : 'مفيش إحداثيات مكاتب صالحة للمقارنة دلوقتي. ابحث بالاسم والعنوان.' })
    setBusy(false)
  }
  useEffect(() => { if (ask > 0) locate() }, [ask])
  const Wrap = inline ? 'div' : 'div'
  return <Wrap className={inline ? 'contents' : 'space-y-2'} data-testid="nearest-office">
    {hideButton && busy && <p role="status" data-testid="nearest-office-locating" className="text-xs font-bold text-slate-500 dark:text-slate-400">{en ? 'Locating you…' : 'بنحدد موقعك...'}</p>}
    {!hideButton && <button type="button" onClick={locate} disabled={busy}
      className={'rf-tap ' + (inline ? 'inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-brand/15 px-2 text-xs font-bold text-brand-ink disabled:opacity-60 dark:text-mint' : 'inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-bold text-brand disabled:opacity-60 dark:border-night-line dark:bg-night-2 dark:text-mint')}>
      <Compass size={15} aria-hidden="true" />{busy ? (en ? 'Locating you…' : 'بنحدد موقعك...') : inline ? (en ? 'Nearest office' : 'أقرب مكتب') : single ? (en ? 'Nearest office to me' : 'أقرب مكتب ليا') : (en ? 'Nearest offices to me' : 'أقرب مكتب لموقعي دلوقتي')}
    </button>}
    {result?.error && <div role="status" className={'rf-page-enter ' + (inline ? 'w-full ' : '') + "rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"}>
      <p>{result.error}</p>
      {/* Ahmed, 8 Dec: a failed location fix left the screen with an explanation and nothing to do about it. */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" onClick={locate} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-3 text-xs font-bold text-white">{en ? 'Try again' : 'حاول تاني'}</button>
        {isNativeApp() && <button type="button" onClick={() => openAppSettings()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-amber-900/30 px-3 text-xs font-bold text-amber-900 dark:border-amber-200/40 dark:text-amber-200">{en ? 'Open location settings' : 'افتح إعدادات الموقع'}</button>}
      </div>
    </div>}
    {result?.hits && <div data-testid={single ? 'nearest-office-one' : 'nearest-office-list'} className={'rf-page-enter ' + (inline ? 'w-full ' : '') + "space-y-1.5 rounded-2xl border border-emerald/30 bg-emerald/10 p-2.5"}>
      <p className="text-xs font-extrabold text-nile dark:text-white">{single ? (en ? 'The office closest to you' : 'أقرب مكتب ليك') : (en ? 'Closest offices' : 'أقرب المكاتب')} {!single&&<span className="font-semibold text-slate-500 dark:text-slate-400">{en ? '(approximate straight-line distance)' : '(مسافة خط مستقيم تقريبية)'}</span>}</p>
      <ul className="space-y-1.5">{result.hits.map((h,hi) => <li key={h.item.id || h.name} {...(hi===0?{'data-m-done':''}:{})} className={'rounded-xl bg-white/80 px-3 dark:bg-night-2/80 ' + (single ? 'space-y-1 py-3' : 'flex items-center justify-between gap-2 py-2 text-xs')}>
        <div className="min-w-0">
          <p className={'break-words ' + (single ? 'text-sm font-extrabold' : 'font-bold')}>{fixHamza(h.name)}</p>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{SERVICE_NAMES[h.item.serviceId] ? SERVICE_NAMES[h.item.serviceId] + ' · ' : ''}<span dir="ltr">{distanceLabel(h.km, lang)}</span></p>
          {single && h.item.hours && <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{h.item.hours}</p>}
          {single && h.item.address && <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{en ? 'Address: ' : 'العنوان: '}{h.item.address}</p>}
          {/^https:\/\//i.test(h.item.sourceUrl || h.item.url || '')
            ? <a data-testid="nearest-office-source" href={h.item.sourceUrl || h.item.url} target="_blank" rel="noreferrer" className="block text-xs font-bold text-brand underline dark:text-mint">{en ? 'Source' : 'المصدر'} · <bdi dir="ltr">{hostOf(h.item.sourceUrl || h.item.url)}</bdi></a>
            : <span data-testid="nearest-office-no-source" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{en ? 'No source link for this office. Confirm before you go.' : 'مفيش رابط مصدر للمكتب ده. اتأكد قبل ما تروح.'}</span>}
        </div>
        <div className={'flex flex-wrap items-center gap-1.5 ' + (single ? '' : 'shrink-0')}>
          {single && telHref(h.item.phone) && <a href={telHref(h.item.phone)} dir="ltr" className="inline-flex items-center gap-1 rounded-xl border border-softgray bg-paper px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night"><Phone size={13} aria-hidden="true"/>{h.item.phone}</a>}
          {placeMapUrl(h.item)&&<a href={placeMapUrl(h.item)} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><MapPin size={13} aria-hidden="true"/>{en ? 'Directions' : 'ودّيني'}</a>}
        </div>
      </li>)}</ul>
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{en ? 'Coordinates are approximate, not live status. Confirm before you go.' : 'الإحداثيات تقريبية ومش حالة تشغيل حية. اتأكد من المكتب قبل ما تتحرك.'}</p>
    </div>}
  </Wrap>
}
