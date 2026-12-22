import { useEffect, useMemo, useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import SourcesLink from './SourcesLink'
import { Bus, ChevronDown } from 'lucide-react'
import { GOVERNORATE_TARIFFS, governorateTariff } from '../data/governorateTariffs'
import { arDate } from '../utils/dateFormat.js'
import { trEn } from '../utils/i18nContent.js'
import { loadRefCollection } from '../utils/refCache'
import { mergeGovernorateTariffCorrections } from '../utils/bundledTransitCorrections.js'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

const GOVS = GOVERNORATE_TARIFFS.map(t => t.gov)
// A tariff corrected in the dashboard is a transitData row of type governorateTariff, layered over the published
// decision here; the document the row came from stays printed as it was.
const STORE_KEY = 'rfq_gov_tariff'

// تعريفة المحافظة قرار محافظ، مش سعر موقف: بتظهر جنب المحافظة في تاب المواصلات، مش جوّه كروت المواقف.
export default function GovTariffCard({ lang = 'ar' }) {
  const [gov, setGov] = useState(() => {
    try {
      const saved = localStorage.getItem(STORE_KEY)
      // GOVS holds the Arabic governorate names the tariff rows are keyed by, so the default is the Arabic name too.
      // It used to go through ts(), which answers 'Cairo' in English - a value no row matches - and the card then
      // rendered empty until the person picked a governorate by hand.
      return saved && GOVS.includes(saved) ? saved : 'القاهرة'
    } catch { return 'القاهرة' }
  })
  const [remoteTransit, setRemoteTransit] = useState([])
  useEffect(() => { loadRefCollection('transitData').then(rows => { if (rows && rows.length) setRemoteTransit(rows) }) }, [])
  const tariffs = useMemo(() => mergeGovernorateTariffCorrections(GOVERNORATE_TARIFFS, remoteTransit), [remoteTransit])
  const rec = tariffs.find(row => row.gov === (governorateTariff(gov)?.gov || gov)) || null
  const pick = g => { setGov(g); try { localStorage.setItem(STORE_KEY, g) } catch {} }

  return <div data-testid="gov-tariff" className="space-y-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 text-sm font-bold text-nile dark:text-white"><Bus size={16} className="text-brand"/>{trEn('تعريفة المحافظة', lang)}</h3>
      <select aria-label={trEn('اختار المحافظة', lang)} value={gov} onChange={e => pick(e.target.value)} className="min-h-11 rounded-xl border border-line bg-paper px-2 py-1 text-xs font-bold text-nile outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-slate-200">
        {GOVS.map(g => <option key={g} value={g}>{g}</option>)}
      </select>
    </div>

    {rec && rec.state === 'none' && <p data-testid="gov-tariff-none" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('مفيش صفحة رسمية منشورة لتعريفة محافظة {gov} لحد الآن، فمفيش أرقام نعرضها.', lang, { gov: rec.gov })}{rec.detail ? ` ${rec.detail}` : ''}</p>}

    {rec && rec.state !== 'none' && <>
      <p data-testid="gov-tariff-head" className="text-xs font-bold leading-5 text-ink/80 dark:text-white/80">{rec.pageLabel} — <bdi dir="auto">{arDate(rec.date)}</bdi></p>
      {rec.values && <div className="flex flex-wrap gap-1.5">{rec.values.map(v => <span key={v.label} className="rounded-xl bg-paper px-2 py-1 text-xs font-semibold text-ink/80 dark:bg-night dark:text-slate-300">{v.label}: <b>{v.fare}</b></span>)}</div>}
      {/* 14 Dec 2026: a record marked «numbers» whose figures live only in the governorate's own scanned table says so
          here, so the card never reads as if the app carries the fares. The document's link stays on the sources page. */}
      {rec.state === 'numbers' && !(rec.values && rec.values.length) && <p data-testid="gov-tariff-in-document" className="text-xs font-bold leading-5 text-amber-800 dark:text-amber-300">{trEn('الأرقام في جدول المحافظة الرسمي نفسه (مستند مصوّر) — مش منقولة في التطبيق. اللينك في «المصادر».', lang)}</p>}
      {rec.state === 'no-numbers' && <p data-testid="gov-tariff-no-numbers" className="text-xs font-bold leading-5 text-amber-800 dark:text-amber-300">{trEn('القرار منشور من غير جدول أرقام.', lang)}</p>}
      {/* The decree's own text and where it was read sit behind one tap: the screen's job is choosing how to
          travel, and the paragraph was pushing the modes and the nearest-station actions below the fold. Nothing
          is dropped — the paragraph, the source link and its reading date are all still here. */}
      <details data-testid="gov-tariff-more" className="group">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-xs font-bold text-brand dark:text-mint">{trEn('اقرأ القرار', lang)}<ChevronDown size={14} className="transition-transform group-open:rotate-180" aria-hidden="true"/></summary>
        <div className="space-y-2 pt-1">
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{rec.detail}</p>
          <SourcesLink lang={lang} className="text-xs" />
        </div>
      </details>
    </>}

    <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('دي تعريفة المحافظة (قرار المحافظ) — مش سعر موقف معيّن.', lang)}</p>
  </div>
}
