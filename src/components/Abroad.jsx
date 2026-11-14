import { useEffect, useState } from 'react'
import { Clock, ExternalLink, Globe, MapPin, Phone } from 'lucide-react'
import { ABROAD_META, ABROAD_SERVICES, EMBASSIES } from '../data/abroad'

export default function Abroad() {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [prayers, setPrayers] = useState(null)
  const [loadingP, setLoadingP] = useState(false)

  const current = EMBASSIES[selectedIdx] || EMBASSIES[0]

  useEffect(() => {
    let cancelled = false
    setLoadingP(true)
    setPrayers(null)
    fetch(`${ABROAD_META.prayerApi}?city=${encodeURIComponent(current.cityEn)}&country=${encodeURIComponent(current.countryEn)}&method=${current.method}`)
      .then(r => r.json())
      .then(j => {
        if (!cancelled && j?.code === 200 && j?.data?.timings) {
          const t = j.data.timings
          setPrayers({ Fajr: t.Fajr, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha })
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingP(false) })
    return () => { cancelled = true }
  }, [current])

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
        <h3 className="mb-3 flex items-center gap-2 font-bold"><Globe size={18} className="text-emerald" />اختر الدولة / المدينة</h3>
        <div className="flex flex-wrap gap-2">
          {EMBASSIES.map((e, i) => (
            <button
              key={e.country}
              onClick={() => setSelectedIdx(i)}
              className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (selectedIdx === i ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}
            >
              {e.country}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <h4 className="mb-1 font-bold">{current.name}</h4>
        <p className="mb-1 text-xs text-slate-600 dark:text-slate-300">{current.address}</p>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">ساعات العمل: {current.hours}</p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${current.lat},${current.lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white"
          >
            <MapPin size={14} />الموقع
          </a>
          {current.phone && (
            <a href={`tel:${current.phone}`} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700" dir="ltr">
              <Phone size={14} />{current.phone}
            </a>
          )}
          {current.url && (
            <a href={current.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700">
              <ExternalLink size={14} />الموقع الرسمي
            </a>
          )}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <h4 className="mb-3 flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة في {current.country}</h4>
        {loadingP && <p className="text-xs text-slate-500">جاري جلب المواقيت...</p>}
        {!loadingP && !prayers && <p className="text-xs text-slate-500">تعذر تحميل المواقيت، تأكد من الاتصال بالإنترنت.</p>}
        {prayers && (
          <div className="grid grid-cols-5 gap-2 text-center">
            {[['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']].map(([k, l]) => (
              <div key={k} className="rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-700/60">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">{l}</p>
                <p className="mt-1 text-xs font-bold text-[#047857] dark:text-emerald" dir="ltr">{prayers[k]}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
        <h4 className="mb-3 font-bold">روابط وخدمات المصريين بالخارج</h4>
        <div className="space-y-2">
          {ABROAD_SERVICES.map((s, i) => (
            <a key={i} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-700/60">
              <span>{s.name}</span>
              <ExternalLink size={15} className="shrink-0 text-emerald" />
            </a>
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {ABROAD_META.note}<br />المصدر: {ABROAD_META.source} · آخر مراجعة: {ABROAD_META.verifiedAt}
      </p>
    </div>
  )
}
